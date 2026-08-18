const express = require('express');
const Recipe = require('../models/Recipe');
const WeeklyPlan = require('../models/WeeklyPlan');
const UserTasteProfile = require('../models/UserTasteProfile');
const UserProfile = require('../models/UserProfile');
const ApiCallLog = require('../models/ApiCallLog');
const { auth, asyncHandler } = require('../middleware/auth');
const { planWeeklyDishes } = require('../utils/ai');
const { getDishScores, trackEvent } = require('../utils/behavior');
const { buildIngredientIndex, parseAmount, fuzzyMatch } = require('../utils/nutritionCalc');

const router = express.Router();

// 计划接口全部需要登录（v4 新增纯增量接口，旧版小程序不调用）
router.use(auth);

const PLAN_DAYS = 1; // 单天计划：午餐 1 主菜 + 晚餐 1 主菜 + 1 配餐，每天生成
const ANTI_REPEAT_DAYS = 3; // 自动生成的菜在近 3 天的计划内不重复
const DINNER_CUTOFF_HOUR = 19; // 19:00 后视为已过晚餐，计划从明天起
const CANDIDATE_LIMIT = 40; // 喂给大模型的候选菜上限
const MEALS = ['lunch', 'dinner']; // 每日两餐
const MAIN_DISH_TYPES = ['荤菜', '素菜', '主食']; // 主菜槽类型（绝不用汤羹当主菜）
const SIDE_DISH_TYPES = ['汤羹', '素菜', '凉菜']; // 晚餐配餐槽类型

// ========== 日期工具（统一按北京时间 UTC+8，避免服务器 UTC 时区误判） ==========
function pad(n) { return String(n).padStart(2, '0'); }
/** 返回表示当前北京墙上时间的 Date（用 getUTC* 方法读取北京年月日时） */
function chinaNow() {
  return new Date(Date.now() + 8 * 3600 * 1000);
}
function formatDate(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function addDays(dateStr, n) {
  const dt = new Date(dateStr + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + n);
  return formatDate(dt);
}
/** 滚动起点：北京时间 19 点前从今天起，否则从明天起 */
function rollingStart() {
  const now = chinaNow();
  if (now.getUTCHours() >= DINNER_CUTOFF_HOUR) now.setUTCDate(now.getUTCDate() + 1);
  return formatDate(now);
}
/** 单天计划有效期：当天 + 前一晚（19 点后生成给明天用，今晚仍可见） */
function isPlanActive(plan, today) {
  if (!plan?.weekStart) return false;
  return plan.weekStart === today || plan.weekStart === addDays(today, 1);
}
async function findActivePlan(userId) {
  const today = formatDate(chinaNow());
  const plans = await WeeklyPlan.find({ userId });
  return plans
    .filter(p => isPlanActive(p, today) && (p.days || []).length)
    .sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1))[0] || null;
}

// ========== 数据结构归一化（v4 单餐 / v5 对象 / v6 数组 → 统一为数组） ==========
/** 把任意版本的 day.meals 归一化成 { lunch: [entry], dinner: [entry] } */
function normalizeMeals(day) {
  const out = { lunch: [], dinner: [] };
  if (day.meals && typeof day.meals === 'object') {
    MEALS.forEach(mk => {
      const v = day.meals[mk];
      if (Array.isArray(v)) {
        out[mk] = v.filter(Boolean);
      } else if (v && typeof v === 'object') {
        out[mk] = [v];
      }
    });
    // v5 的 dinnerSide 并入晚餐数组
    const side = day.meals.dinnerSide;
    if (side && typeof side === 'object') out.dinner.push(side);
  } else if (day.recipeId != null) {
    // v4 天级单餐结构 → 视为晚餐
    out.dinner = [{ recipeId: day.recipeId, dishIndex: day.dishIndex, reason: day.reason || '' }];
  }
  return out;
}

// ========== 候选菜池 ==========
/**
 * 全库菜品展开为候选条目（同名菜去重），按「口味画像分 + 行为热度分」排序
 */
async function loadCandidates(userId) {
  const all = await Recipe.find({ deletedAt: null, 'content.dishes.0': { $exists: true } });
  const dishScores = await getDishScores();
  let profile = null;
  if (userId) {
    profile = await UserTasteProfile.findOne({ userId });
  }

  const seenNames = new Set();
  const out = [];
  for (const r of all) {
    const dishes = r.content?.dishes || [];
    dishes.forEach((dish, dishIndex) => {
      const name = String(dish.name || '').trim();
      if (!name || seenNames.has(name)) return; // 同名菜去重（预置与生成重复）
      seenNames.add(name);

      // 口味画像打分（与 /recipe/recommend 同口径）
      let taste = 0;
      if (profile && (profile.eventCount || 0) > 0) {
        if (dish.cuisine && profile.cuisines?.[dish.cuisine]) taste += profile.cuisines[dish.cuisine];
        if (dish.flavor && profile.flavors?.[dish.flavor]) taste += profile.flavors[dish.flavor];
        if (dish.dishType && profile.dishTypes?.[dish.dishType]) taste += profile.dishTypes[dish.dishType];
      }
      const hot = dishScores.get(`${r._id}:${dishIndex}`) || 0;

      out.push({
        recipeId: r._id,
        dishIndex,
        dish,
        name,
        dishType: dish.dishType || '',
        flavor: dish.flavor || '',
        cuisine: dish.cuisine || '',
        cookMethod: dish.cookMethod || '',
        cookTime: dish.cookTime || 15,
        difficulty: dish.difficulty || '简单',
        coverImage: r.coverImage || '',
        score: taste + hot
      });
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

// ========== 序列化（每餐为数组，手动指定菜直接内联） ==========
function serializeEntry(entry, candMap) {
  if (!entry) return null;
  // 手动指定的池外菜：直接用内联 dish 数据
  if (entry.manual && entry.manualDish) {
    return { ...entry.manualDish, _manual: true, reason: entry.reason || '' };
  }
  const cand = candMap.get(`${entry.recipeId}:${entry.dishIndex}`);
  if (!cand) return null; // 菜谱被删除/下架时该条目置空
  const d = cand.dish || {};
  return {
    _recipeId: cand.recipeId,
    _dishIndex: cand.dishIndex,
    name: cand.name,
    dishType: cand.dishType,
    flavor: cand.flavor,
    ingredients: d.ingredients || [],
    cookTime: cand.cookTime,
    difficulty: cand.difficulty,
    nutrition: d.nutrition || {},
    missingIngredients: d.missingIngredients || [],
    coverImage: cand.coverImage,
    reason: entry.reason || ''
  };
}

function serializePlan(plan, candidates) {
  const map = new Map(candidates.map(c => [`${c.recipeId}:${c.dishIndex}`, c]));
  const days = [];
  for (const day of plan.days || []) {
    const meals = normalizeMeals(day);
    const lunch = meals.lunch.map(e => serializeEntry(e, map)).filter(Boolean);
    const dinner = meals.dinner.map(e => serializeEntry(e, map)).filter(Boolean);
    if (lunch.length === 0 && dinner.length === 0) continue;
    days.push({ date: day.date, meals: { lunch, dinner } });
  }
  return { weekStart: plan.weekStart, generatedBy: plan.generatedBy || 'ai', days };
}

// ========== 采购清单（按食材库分类 + 用量汇总） ==========
const CATEGORY_LABELS = {
  meat: '肉类', egg: '蛋奶', seafood: '海鲜', vegetable: '蔬菜',
  bean: '豆制品', dairy: '奶制品', grain: '主食', fruit: '水果',
  seasoning: '调味', other: '其他'
};
const CATEGORY_ORDER = ['meat', 'egg', 'seafood', 'vegetable', 'bean', 'dairy', 'grain', 'fruit', 'seasoning', 'other'];

function fmtAmount(grams) {
  if (!grams || grams <= 0) return '';
  return `${Math.round(grams)}g`;
}

/** 汇总计划内所有餐品食材 → 按分类分组 + 用量求和 */
async function buildShopping(days) {
  const allIngs = [];
  for (const day of days) {
    for (const mk of MEALS) {
      (day.meals?.[mk] || []).forEach(dish => {
        (dish?.ingredients || []).forEach(i => {
          const name = (i?.name || '').trim();
          if (name) allIngs.push({ name, amount: i.amount });
        });
      });
    }
  }
  if (allIngs.length === 0) return [];

  const names = [...new Set(allIngs.map(i => i.name))];
  const { nameToIngredient } = await buildIngredientIndex(names);

  const agg = new Map(); // 标准名 -> { name, category, grams }
  for (const item of allIngs) {
    const ing = fuzzyMatch(item.name, nameToIngredient);
    const key = ing ? ing.name : item.name;
    const category = ing?.category || 'other';
    if (!agg.has(key)) agg.set(key, { name: key, category, grams: 0 });
    agg.get(key).grams += parseAmount(item.amount, ing) || 0;
  }

  const groups = new Map();
  for (const { name, category, grams } of agg.values()) {
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push({ name, amount: fmtAmount(grams) });
  }

  return CATEGORY_ORDER
    .filter(c => groups.has(c))
    .map(c => ({
      category: c,
      label: CATEGORY_LABELS[c] || '其他',
      items: groups.get(c).sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0))
    }));
}

// ========== 兜底：加权随机选菜 ==========
function fallbackPick(candidates, count) {
  const bag = [...candidates];
  const picked = [];
  while (picked.length < count && bag.length > 0) {
    const total = bag.reduce((s, c) => s + c.score + 1, 0);
    let roll = Math.random() * total;
    let chosen = 0;
    for (let i = 0; i < bag.length; i++) {
      roll -= bag[i].score + 1;
      if (roll <= 0) { chosen = i; break; }
    }
    picked.push(bag.splice(chosen, 1)[0]);
  }
  return picked.map(c => ({ candidate: c, reason: '' }));
}

/** 收集计划内所有池内菜 key（防重/换菜用，兼容新旧结构） */
function collectEntryKeys(plan) {
  const keys = new Set();
  (plan?.days || []).forEach(d => {
    const meals = normalizeMeals(d);
    MEALS.forEach(mk => {
      meals[mk].forEach(e => {
        if (e && e.recipeId != null) keys.add(`${e.recipeId}:${e.dishIndex}`);
      });
    });
  });
  return keys;
}

/** 收集计划内所有菜名（手动池外菜也算，用于前端重复提示/防重） */
function collectEntryNames(plan, all) {
  const names = [];
  (plan?.days || []).forEach(d => {
    const meals = normalizeMeals(d);
    MEALS.forEach(mk => {
      meals[mk].forEach(e => {
        if (!e) return;
        if (e.manual && e.manualDish?.name) names.push(e.manualDish.name);
        else if (e.recipeId != null) {
          const cand = all.find(c => `${c.recipeId}:${c.dishIndex}` === `${e.recipeId}:${e.dishIndex}`);
          if (cand) names.push(cand.name);
        }
      });
    });
  });
  return names;
}

/**
 * 获取当前有效计划（当天 / 前一晚生成的明天计划），无则返回 data: null
 * GET /api/plan/current
 */
router.get('/current', asyncHandler(async (req, res) => {
  const plan = await findActivePlan(req.userId);
  if (!plan) {
    return res.json({ success: true, data: null });
  }
  const candidates = await loadCandidates(req.userId);
  const data = serializePlan(plan, candidates);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data });
}));

/**
 * 单天计划核心逻辑（/generate 调用）
 * 起点自动计算：19 点前今天起、否则明天起
 * 防重：近 ANTI_REPEAT_DAYS 天计划里的菜名从候选池剔除（含手动指定的池外菜）
 * 流程：候选池(口味+热度 Top40) → 排除近几天菜名 → 大模型挑 午主菜+晚主菜+晚配餐 → 失败按类型加权随机兜底
 * @returns {Promise<null|{plan: object, candidates: Array}>} 菜谱库为空时返回 null
 */
async function generatePlanFor(userId) {
  const weekStart = rollingStart();

  const all = await loadCandidates(userId);
  if (all.length < 3) return null;

  // 防重复：近 ANTI_REPEAT_DAYS 天（含当天重排）所有计划里的菜名，从候选池剔除
  const windowStart = addDays(weekStart, -(ANTI_REPEAT_DAYS - 1));
  const existing = await WeeklyPlan.find({ userId });
  const recentNames = new Set();
  existing.forEach(p => {
    if (!p?.weekStart || p.weekStart < windowStart || p.weekStart > weekStart) return;
    collectEntryNames(p, all).forEach(n => recentNames.add(n));
  });
  const pool = all.filter(c => !recentNames.has(c.name)).slice(0, CANDIDATE_LIMIT);
  const candidates = pool.length >= 3 ? pool : all.slice(0, CANDIDATE_LIMIT);

  // 用户偏好/健康约束摘要（喂给规划 Agent）
  let preferences = '';
  try {
    const up = await UserProfile.findOne({ userId });
    const parts = [];
    if (up?.targetGoal && up.targetGoal !== '无') parts.push(`目标：${up.targetGoal}`);
    if (up?.healthConditions?.length) parts.push(`健康约束：${up.healthConditions.join('、')}`);
    if (up?.dietaryRestrictions?.length) parts.push(`饮食禁忌：${up.dietaryRestrictions.join('、')}`);
    if (up?.allergies?.length) parts.push(`过敏原（严禁）：${up.allergies.join('、')}`);
    preferences = parts.join('；');
  } catch (e) { /* 画像缺失不影响计划生成 */ }

  let generatedBy = 'ai';
  const planRes = await planWeeklyDishes({
    candidates,
    lastWeekNames: [...recentNames],
    preferences,
    days: PLAN_DAYS
  });
  // 记录多餐规划 AI 调用日志（后台 API 日志可见）
  if (planRes && planRes._meta) {
    await ApiCallLog.create({
      userId,
      callType: 'weekly_plan',
      modelName: planRes._meta.model || '',
      configName: planRes._meta.configName || '',
      inputTokens: planRes._meta.usage?.inputTokens || 0,
      outputTokens: planRes._meta.usage?.outputTokens || 0,
      cost: 0,
      cacheHit: false,
      request: `午晚餐规划 ${PLAN_DAYS} 天|候选${candidates.length}道`,
      response: planRes.picks ? JSON.stringify(planRes.picks).slice(0, 300) : '解析失败，降级随机'
    });
  }
  const picks = planRes ? planRes.picks : null;
  let dayMeals; // { lunch: [entry], dinner: [entry] }
  if (picks && picks[0]) {
    const p = picks[0];
    const toEntry = (slot, fallbackReason) => slot
      ? { recipeId: candidates[slot.index].recipeId, dishIndex: candidates[slot.index].dishIndex, reason: slot.reason || '' }
      : null;
    dayMeals = {
      lunch: [toEntry(p.lunch)].filter(Boolean),
      dinner: [toEntry(p.dinner), toEntry(p.side)].filter(Boolean)
    };
  } else {
    // 降级：按类型加权随机（主菜槽不出汤羹，配餐槽优先汤/素/凉）
    generatedBy = 'fallback';
    const mains = candidates.filter(c => MAIN_DISH_TYPES.includes(c.dishType));
    const [lunchPick] = fallbackPick(mains.length ? mains : candidates, 1);
    const lunchKey = lunchPick ? `${lunchPick.candidate.recipeId}:${lunchPick.candidate.dishIndex}` : '';
    const dinnerMains = (mains.length ? mains : candidates).filter(c => `${c.recipeId}:${c.dishIndex}` !== lunchKey);
    const [dinnerPick] = fallbackPick(dinnerMains.length ? dinnerMains : candidates, 1);
    const dinnerKey = dinnerPick ? `${dinnerPick.candidate.recipeId}:${dinnerPick.candidate.dishIndex}` : '';
    const sides = candidates.filter(c => SIDE_DISH_TYPES.includes(c.dishType)
      && `${c.recipeId}:${c.dishIndex}` !== lunchKey && `${c.recipeId}:${c.dishIndex}` !== dinnerKey);
    const [sidePick] = fallbackPick(sides, 1);
    dayMeals = {
      lunch: lunchPick ? [{ recipeId: lunchPick.candidate.recipeId, dishIndex: lunchPick.candidate.dishIndex, reason: '' }] : [],
      dinner: [
        dinnerPick ? { recipeId: dinnerPick.candidate.recipeId, dishIndex: dinnerPick.candidate.dishIndex, reason: '' } : null,
        sidePick ? { recipeId: sidePick.candidate.recipeId, dishIndex: sidePick.candidate.dishIndex, reason: '' } : null
      ].filter(Boolean)
    };
  }

  // 写入新计划；清理超出防重窗口的旧计划（窗口内的保留用于跨期防重）
  const planDays = [{ date: weekStart, meals: dayMeals }];
  for (const p of existing) {
    if (p.weekStart < windowStart) {
      try { await WeeklyPlan.deleteMany({ _id: p._id }); } catch (e) { /* ignore */ }
    }
  }
  let plan = await WeeklyPlan.findOne({ userId, weekStart });
  if (!plan) {
    plan = await WeeklyPlan.create({ userId, weekStart, days: planDays, generatedBy });
  } else {
    plan.days = planDays;
    plan.generatedBy = generatedBy;
    await plan.save();
  }

  // 采纳埋点：每道菜记一次 plan_adopt（热度权重 ×4）
  MEALS.forEach(mk => {
    dayMeals[mk].forEach(m => {
      trackEvent({ userId, recipeId: m.recipeId, dishIndex: m.dishIndex, eventType: 'plan_adopt', source: 'plan' });
    });
  });

  return { plan, candidates: all };
}

/**
 * 生成单天计划（午主菜 + 晚主菜 + 晚配餐，近 3 天不重样）
 * POST /api/plan/generate
 */
router.post('/generate', asyncHandler(async (req, res) => {
  const gen = await generatePlanFor(req.userId);
  if (!gen) {
    return res.status(404).json({ success: false, errMsg: '菜谱库为空，无法生成计划' });
  }
  const data = serializePlan(gen.plan, gen.candidates);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data });
}));

/** 定位计划内某天的某餐数组（自动归一化旧结构） */
function locateMealArray(plan, date, meal) {
  const day = (plan.days || []).find(d => d.date === date);
  if (!day) return null;
  const normalized = normalizeMeals(day);
  day.meals = normalized; // 写回归一化结构，后续操作统一按数组
  return day.meals[meal];
}

/**
 * 换一道：替换指定日期某餐第 index 道菜（加权随机，不额外调用大模型）
 * POST /api/plan/swap  body: { date, meal: 'lunch'|'dinner', index }
 */
router.post('/swap', asyncHandler(async (req, res) => {
  const date = req.body?.date;
  const meal = MEALS.includes(req.body?.meal) ? req.body.meal : 'dinner';
  const index = Number(req.body?.index);
  const plan = await findActivePlan(req.userId);
  if (!plan) {
    return res.status(404).json({ success: false, errMsg: '当前没有有效计划，请先生成' });
  }
  const arr = locateMealArray(plan, date, meal);
  if (!arr || !Number.isInteger(index) || index < 0 || index >= arr.length) {
    return res.status(400).json({ success: false, errMsg: '该菜位不在计划内' });
  }

  const all = await loadCandidates(req.userId);
  const usedKeys = collectEntryKeys(plan);
  const alternatives = all.filter(c => !usedKeys.has(`${c.recipeId}:${c.dishIndex}`));
  if (alternatives.length === 0) {
    return res.status(409).json({ success: false, errMsg: '菜谱库里没有更多新菜了' });
  }

  const [picked] = fallbackPick(alternatives, 1);
  arr[index] = { recipeId: picked.candidate.recipeId, dishIndex: picked.candidate.dishIndex, reason: '' };
  await plan.save();

  trackEvent({ userId: req.userId, recipeId: arr[index].recipeId, dishIndex: arr[index].dishIndex, eventType: 'plan_adopt', source: 'plan_swap' });

  const data = serializePlan(plan, all);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data });
}));

/**
 * 手动指定 / 加菜：用户在计划内自己输入一道菜
 * 带 index → 替换该位置；不带 index → 追加到该餐末尾（加一道）
 * 命中菜谱库 → 关联池内菜谱（可点详情）；未命中 → 存为自由文本条目
 * POST /api/plan/manual-set  body: { date, meal, name, index? }
 */
router.post('/manual-set', asyncHandler(async (req, res) => {
  const { date, meal, name } = req.body || {};
  const mealKey = MEALS.includes(meal) ? meal : 'dinner';
  const rawIndex = req.body?.index;
  const dishName = String(name || '').trim();
  if (!dishName) {
    return res.status(400).json({ success: false, errMsg: '请输入菜名' });
  }
  const plan = await findActivePlan(req.userId);
  if (!plan) {
    return res.status(404).json({ success: false, errMsg: '当前没有有效计划，请先生成' });
  }
  const arr = locateMealArray(plan, date, mealKey);
  if (!arr) {
    return res.status(400).json({ success: false, errMsg: '该日期不在计划内' });
  }
  // 替换模式需校验 index；追加模式不校验
  const isReplace = rawIndex != null;
  const index = Number(rawIndex);
  if (isReplace && (!Number.isInteger(index) || index < 0 || index >= arr.length)) {
    return res.status(400).json({ success: false, errMsg: '该菜位不在计划内' });
  }

  const all = await loadCandidates(req.userId);
  // 池内匹配：规范化后精确匹配优先，其次双向包含匹配
  const norm = s => String(s || '').replace(/\s/g, '').toLowerCase();
  const q = norm(dishName);
  const match = all.find(c => norm(c.name) === q)
    || all.find(c => norm(c.name).includes(q) || q.includes(norm(c.name)));

  const entry = match
    ? { recipeId: match.recipeId, dishIndex: match.dishIndex, reason: '手动指定' }
    : {
        manual: true,
        reason: '手动指定',
        manualDish: {
          name: dishName, dishType: '', flavor: '', ingredients: [],
          cookTime: 0, difficulty: '', nutrition: {}, missingIngredients: [], coverImage: ''
        }
      };
  if (isReplace) arr[index] = entry;
  else arr.push(entry);
  await plan.save();

  if (match) {
    trackEvent({ userId: req.userId, recipeId: match.recipeId, dishIndex: match.dishIndex, eventType: 'plan_adopt', source: 'plan_manual' });
  }

  const data = serializePlan(plan, all);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data, matched: !!match });
}));

/**
 * 删除某餐里的一道菜（手动加的或 AI 排的都可删）
 * POST /api/plan/remove  body: { date, meal, index }
 */
router.post('/remove', asyncHandler(async (req, res) => {
  const date = req.body?.date;
  const meal = MEALS.includes(req.body?.meal) ? req.body.meal : 'dinner';
  const index = Number(req.body?.index);
  const plan = await findActivePlan(req.userId);
  if (!plan) {
    return res.status(404).json({ success: false, errMsg: '当前没有有效计划，请先生成' });
  }
  const arr = locateMealArray(plan, date, meal);
  if (!arr || !Number.isInteger(index) || index < 0 || index >= arr.length) {
    return res.status(400).json({ success: false, errMsg: '该菜位不在计划内' });
  }
  arr.splice(index, 1);
  await plan.save();

  const all = await loadCandidates(req.userId);
  const data = serializePlan(plan, all);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data });
}));

/**
 * 手动指定时的池内菜名联想（前端输入时防抖调用）
 * GET /api/plan/search-dish?name=番茄
 */
router.get('/search-dish', asyncHandler(async (req, res) => {
  const name = String(req.query.name || '').trim();
  if (!name) return res.json({ success: true, data: [] });
  const all = await loadCandidates(req.userId);
  const norm = s => String(s || '').replace(/\s/g, '').toLowerCase();
  const q = norm(name);
  const matches = all
    .filter(c => norm(c.name).includes(q))
    .slice(0, 5)
    .map(c => ({ name: c.name, recipeId: c.recipeId, dishIndex: c.dishIndex, dishType: c.dishType, flavor: c.flavor, cookTime: c.cookTime }));
  res.json({ success: true, data: matches });
}));

module.exports = router;
