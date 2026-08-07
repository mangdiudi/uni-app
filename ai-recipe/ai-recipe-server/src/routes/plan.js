const express = require('express');
const Recipe = require('../models/Recipe');
const WeeklyPlan = require('../models/WeeklyPlan');
const UserTasteProfile = require('../models/UserTasteProfile');
const UserProfile = require('../models/UserProfile');
const { auth, asyncHandler } = require('../middleware/auth');
const { planWeeklyDishes } = require('../utils/ai');
const { getDishScores, trackEvent } = require('../utils/behavior');

const router = express.Router();

// 周计划全部需要登录（v4 新增纯增量接口，旧版小程序不调用）
router.use(auth);

const PLAN_DAYS = 5; // 先做工作日 5 天，控制成本
const CANDIDATE_LIMIT = 40; // 喂给大模型的候选菜上限

// ========== 日期工具 ==========
function pad(n) { return String(n).padStart(2, '0'); }
function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function currentWeekStart() {
  const dt = new Date();
  const day = dt.getDay() === 0 ? 7 : dt.getDay();
  dt.setDate(dt.getDate() - (day - 1));
  return formatDate(dt);
}
function normalizeWeekStart(input) {
  return /^\d{4}-\d{2}-\d{2}$/.test(input || '') ? input : currentWeekStart();
}
function prevWeekStart(weekStart) {
  const dt = new Date(weekStart + 'T00:00:00');
  dt.setDate(dt.getDate() - 7);
  return formatDate(dt);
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
 * 获取本周计划（无则返回 data: null）
 * GET /api/plan/current?weekStart=2026-08-03
 */
router.get('/current', asyncHandler(async (req, res) => {
  const weekStart = normalizeWeekStart(req.query.weekStart);
  const plan = await WeeklyPlan.findOne({ userId: req.userId, weekStart });
  if (!plan || !(plan.days || []).length) {
    return res.json({ success: true, data: null });
  }
  const candidates = await loadCandidates(req.userId);
  res.json({ success: true, data: serializePlan(plan, candidates) });
}));

/**
 * 生成本周计划（A4 Planner）
 * POST /api/plan/generate  body: { weekStart? }
 * 流程：候选池(口味+热度 Top40) → 排除上周菜名 → 大模型挑选+理由 → 失败走加权随机兜底
 */
router.post('/generate', asyncHandler(async (req, res) => {
  const weekStart = normalizeWeekStart(req.body?.weekStart);

  const all = await loadCandidates(req.userId);
  if (all.length === 0) {
    return res.status(404).json({ success: false, errMsg: '菜谱库为空，无法生成计划' });
  }

  // 防周间重复：上周计划里的菜名从候选池剔除
  const lastPlan = await WeeklyPlan.findOne({ userId: req.userId, weekStart: prevWeekStart(weekStart) });
  const lastNameSet = new Set((lastPlan?.days || [])
    .map(d => all.find(c => c.recipeId === d.recipeId && c.dishIndex === d.dishIndex)?.name)
    .filter(Boolean));
  const pool = all.filter(c => !lastNameSet.has(c.name)).slice(0, CANDIDATE_LIMIT);
  const candidates = pool.length >= PLAN_DAYS ? pool : all.slice(0, CANDIDATE_LIMIT);

  // 用户偏好/健康约束摘要（喂给规划 Agent）
  let preferences = '';
  try {
    const up = await UserProfile.findOne({ userId: req.userId });
    const parts = [];
    if (up?.targetGoal && up.targetGoal !== '无') parts.push(`目标：${up.targetGoal}`);
    if (up?.healthConditions?.length) parts.push(`健康约束：${up.healthConditions.join('、')}`);
    if (up?.dietaryRestrictions?.length) parts.push(`饮食禁忌：${up.dietaryRestrictions.join('、')}`);
    if (up?.allergies?.length) parts.push(`过敏原（严禁）：${up.allergies.join('、')}`);
    preferences = parts.join('；');
  } catch (e) { /* 画像缺失不影响计划生成 */ }

  let generatedBy = 'ai';
  let picks = await planWeeklyDishes({
    candidates,
    lastWeekNames: [...lastNameSet],
    preferences,
    days: Math.min(PLAN_DAYS, candidates.length)
  });
  let selected;
  if (picks) {
    selected = picks.map(p => ({ candidate: candidates[p.index], reason: p.reason }));
  } else {
    generatedBy = 'fallback';
    selected = fallbackPick(candidates, Math.min(PLAN_DAYS, candidates.length));
  }

  // 写入/更新本周计划
  const start = new Date(weekStart + 'T00:00:00');
  const days = selected.map((s, i) => {
    const dt = new Date(start);
    dt.setDate(dt.getDate() + i);
    return { date: formatDate(dt), recipeId: s.candidate.recipeId, dishIndex: s.candidate.dishIndex, reason: s.reason };
  });

  let plan = await WeeklyPlan.findOne({ userId: req.userId, weekStart });
  if (!plan) {
    plan = await WeeklyPlan.create({ userId: req.userId, weekStart, days, generatedBy });
  } else {
    plan.days = days;
    plan.generatedBy = generatedBy;
    await plan.save();
  }

  // 采纳埋点：每道菜记一次 plan_adopt（热度权重 ×4）
  days.forEach(d => {
    trackEvent({ userId: req.userId, recipeId: d.recipeId, dishIndex: d.dishIndex, eventType: 'plan_adopt', source: 'plan' });
  });

  res.json({ success: true, data: serializePlan(plan, candidates) });
}));

/**
 * 换一道：替换指定日期的菜（加权随机，不额外调用大模型）
 * POST /api/plan/swap  body: { weekStart?, date }
 */
router.post('/swap', asyncHandler(async (req, res) => {
  const weekStart = normalizeWeekStart(req.body?.weekStart);
  const date = req.body?.date;
  const plan = await WeeklyPlan.findOne({ userId: req.userId, weekStart });
  if (!plan || !(plan.days || []).length) {
    return res.status(404).json({ success: false, errMsg: '本周还没有计划，请先生成' });
  }
  const day = plan.days.find(d => d.date === date);
  if (!day) {
    return res.status(400).json({ success: false, errMsg: '该日期不在本周计划内' });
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

  res.json({ success: true, data: serializePlan(plan, all) });
}));

module.exports = router;
