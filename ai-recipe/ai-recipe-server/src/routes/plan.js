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

// 周计划全部需要登录（v4 新增纯增量接口，旧版小程序不调用）
router.use(auth);

const PLAN_DAYS = 3; // 滚动 3 天晚餐计划，短视界更保鲜
const DINNER_CUTOFF_HOUR = 19; // 19:00 后视为已过晚餐，计划从明天起
const CANDIDATE_LIMIT = 40; // 喂给大模型的候选菜上限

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
/** 计划是否在有效期：weekStart ≤ 今天 ≤ weekStart + PLAN_DAYS-1 */
function isPlanActive(plan, today) {
  if (!plan?.weekStart) return false;
  return plan.weekStart <= today && today <= addDays(plan.weekStart, PLAN_DAYS - 1);
}
async function findActivePlan(userId) {
  const today = formatDate(chinaNow());
  const plans = await WeeklyPlan.find({ userId });
  return plans
    .filter(p => isPlanActive(p, today) && (p.days || []).length)
    .sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1))[0] || null;
}
async function findLatestPlan(userId) {
  const plans = await WeeklyPlan.find({ userId });
  return plans.sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1))[0] || null;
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
        cookTime: dish.cookTime || 15,
        difficulty: dish.difficulty || '简单',
        coverImage: r.coverImage || '',
        score: taste + hot
      });
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

// ========== 序列化 ==========
function serializeDay(date, cand, reason) {
  const d = cand.dish || {};
  return {
    date,
    recipeId: cand.recipeId,
    dishIndex: cand.dishIndex,
    reason: reason || '',
    dish: {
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
      coverImage: cand.coverImage
    }
  };
}

function serializePlan(plan, candidates) {
  const map = new Map(candidates.map(c => [`${c.recipeId}:${c.dishIndex}`, c]));
  const days = [];
  for (const day of plan.days || []) {
    const cand = map.get(`${day.recipeId}:${day.dishIndex}`);
    if (!cand) continue; // 菜谱被删除/下架时跳过该天
    days.push(serializeDay(day.date, cand, day.reason));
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

/** 汇总计划内所有菜品食材 → 按分类分组 + 用量求和 */
async function buildShopping(days) {
  const allIngs = [];
  for (const day of days) {
    (day.dish?.ingredients || []).forEach(i => {
      const name = (i?.name || '').trim();
      if (name) allIngs.push({ name, amount: i.amount });
    });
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

/**
 * 获取当前有效计划（滚动 3 天窗口内，无则返回 data: null，前端引导生成）
 * 计划期内保留原样（含已过去的日期＝已吃记录），过期后由用户重新生成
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
 * 滚动 3 天计划核心逻辑（/generate 与 /current 自动滚动共用）
 * 起点自动计算：19 点前今天起、否则明天起
 * 流程：候选池(口味+热度 Top40) → 排除上一份计划菜名 → 大模型挑选+理由 → 失败走加权随机兖底
 * @returns {Promise<null|{plan: object, candidates: Array}>} 菜谱库为空时返回 null
 */
async function generatePlanFor(userId) {
  const weekStart = rollingStart();

  const all = await loadCandidates(userId);
  if (all.length === 0) return null;

  // 防重复：上一份计划里的菜名从候选池剔除
  const lastPlan = await findLatestPlan(userId);
  const lastNameSet = new Set((lastPlan?.days || [])
    .map(d => all.find(c => c.recipeId === d.recipeId && c.dishIndex === d.dishIndex)?.name)
    .filter(Boolean));
  const pool = all.filter(c => !lastNameSet.has(c.name)).slice(0, CANDIDATE_LIMIT);
  const candidates = pool.length >= PLAN_DAYS ? pool : all.slice(0, CANDIDATE_LIMIT);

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
    lastWeekNames: [...lastNameSet],
    preferences,
    days: Math.min(PLAN_DAYS, candidates.length)
  });
  // 记录周规划 AI 调用日志（后台 API 日志可见）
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
      request: `周晚餐规划 ${Math.min(PLAN_DAYS, candidates.length)} 天|候选${candidates.length}道`,
      response: planRes.picks ? JSON.stringify(planRes.picks).slice(0, 300) : '解析失败，降级随机'
    });
  }
  let picks = planRes ? planRes.picks : null;
  let selected;
  if (picks) {
    selected = picks.map(p => ({ candidate: candidates[p.index], reason: p.reason }));
  } else {
    generatedBy = 'fallback';
    selected = fallbackPick(candidates, Math.min(PLAN_DAYS, candidates.length));
  }

  // 写入新计划，清理旧计划（每个用户只保留一份）
  const days = selected.map((s, i) => {
    return { date: addDays(weekStart, i), recipeId: s.candidate.recipeId, dishIndex: s.candidate.dishIndex, reason: s.reason };
  });

  await WeeklyPlan.deleteMany({ userId, weekStart: { $ne: weekStart } });
  let plan = await WeeklyPlan.findOne({ userId, weekStart });
  if (!plan) {
    plan = await WeeklyPlan.create({ userId, weekStart, days, generatedBy });
  } else {
    plan.days = days;
    plan.generatedBy = generatedBy;
    await plan.save();
  }

  // 采纳埋点：每道菜记一次 plan_adopt（热度权重 ×4）
  days.forEach(d => {
    trackEvent({ userId, recipeId: d.recipeId, dishIndex: d.dishIndex, eventType: 'plan_adopt', source: 'plan' });
  });

  return { plan, candidates: all };
}

/**
 * 生成滚动 3 天计划（A4 Planner）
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

/**
 * 换一道：替换指定日期的菜（加权随机，不额外调用大模型）
 * POST /api/plan/swap  body: { date }
 */
router.post('/swap', asyncHandler(async (req, res) => {
  const date = req.body?.date;
  const plan = await findActivePlan(req.userId);
  if (!plan) {
    return res.status(404).json({ success: false, errMsg: '当前没有有效计划，请先生成' });
  }
  const day = plan.days.find(d => d.date === date);
  if (!day) {
    return res.status(400).json({ success: false, errMsg: '该日期不在计划内' });
  }

  const all = await loadCandidates(req.userId);
  const usedKeys = new Set(plan.days.map(d => `${d.recipeId}:${d.dishIndex}`));
  const alternatives = all.filter(c => !usedKeys.has(`${c.recipeId}:${c.dishIndex}`));
  if (alternatives.length === 0) {
    return res.status(409).json({ success: false, errMsg: '菜谱库里没有更多新菜了' });
  }

  const [picked] = fallbackPick(alternatives, 1);
  day.recipeId = picked.candidate.recipeId;
  day.dishIndex = picked.candidate.dishIndex;
  day.reason = picked.candidate.reason || '';
  await plan.save();

  trackEvent({ userId: req.userId, recipeId: day.recipeId, dishIndex: day.dishIndex, eventType: 'plan_adopt', source: 'plan_swap' });

  const data = serializePlan(plan, all);
  data.shopping = await buildShopping(data.days);
  res.json({ success: true, data });
}));

module.exports = router;
