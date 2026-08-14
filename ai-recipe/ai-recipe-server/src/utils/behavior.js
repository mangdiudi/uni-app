/**
 * behavior.js — 行为事件采集 + 口味画像增量聚合 + 菜品热度计算
 * 设计原则：
 * - trackEvent 全异步且不阻塞主流程（调用方不 await 也不报错）
 * - view 事件 24h 内同用户同菜谱只记一次（防刷 viewCount 式污染）
 * - dishScore 带时间衰减（0.9^(天数/7)），两周前的行为权重减半
 */
const BehaviorEvent = require('../models/BehaviorEvent');
const UserTasteProfile = require('../models/UserTasteProfile');
const Recipe = require('../models/Recipe');

// ========== 事件权重（用于热度与画像） ==========
const EVENT_WEIGHTS = {
  generate: 3,
  view: 1,
  favorite: 5,
  unfavorite: -3,
  draw_skip: -1,
  plan_adopt: 4,
  copy_shopping: 2,
  cook_done: 6,
  dish_pick: 4
};

const VALID_EVENT_TYPES = Object.keys(EVENT_WEIGHTS).concat(['search']);

// ========== view 事件 24h 去重（内存级，重启清零可接受） ==========
const viewDedup = new Map(); // key: userId:recipeId -> timestamp
setInterval(() => {
  const cutoff = Date.now() - 24 * 3600 * 1000;
  for (const [key, ts] of viewDedup) {
    if (ts < cutoff) viewDedup.delete(key);
  }
}, 3600 * 1000).unref();

/**
 * 记录行为事件（主入口）
 * @returns {Promise<boolean>} 是否实际落库（被去重拦截返回 false）
 */
async function trackEvent({ userId, recipeId = '', dishIndex = -1, eventType, source = '', meta = {} }) {
  try {
    if (!eventType || !VALID_EVENT_TYPES.includes(eventType)) return false;
    if (userId && eventType === 'view' && recipeId) {
      const key = `${userId}:${recipeId}`;
      const last = viewDedup.get(key);
      if (last && Date.now() - last < 24 * 3600 * 1000) return false;
      viewDedup.set(key, Date.now());
    }
    await BehaviorEvent.create({
      userId: userId || '',
      recipeId: recipeId || '',
      dishIndex: Number.isInteger(dishIndex) ? dishIndex : -1,
      eventType,
      source,
      meta
    });
    // 正向行为增量更新口味画像（异步，不阻塞）
    if (userId && recipeId && eventType !== 'search') {
      updateTasteProfile(userId, recipeId, eventType).catch(() => {});
    }
    return true;
  } catch (e) {
    console.warn('[Behavior] 事件记录失败:', e.message);
    return false;
  }
}

// ========== 口味画像增量聚合 ==========
function addWeight(map, key, weight) {
  if (!key) return;
  map[key] = Math.max(0, (map[key] || 0) + weight);
}

async function updateTasteProfile(userId, recipeId, eventType) {
  const weight = EVENT_WEIGHTS[eventType] || 0;
  if (weight === 0) return;

  const recipe = await Recipe.findOne({ _id: recipeId });
  if (!recipe || !recipe.content?.dishes?.length) return;

  let profile = await UserTasteProfile.findOne({ userId });
  if (!profile) profile = await UserTasteProfile.create({ userId });

  const cuisines = profile.cuisines || {};
  const flavors = profile.flavors || {};
  const dishTypes = profile.dishTypes || {};
  const ingredients = profile.ingredients || {};

  // 菜谱内所有菜品的标签都计入（权重均摊），保持聚合简单稳定
  const dishes = recipe.content.dishes;
  dishes.forEach(dish => {
    addWeight(cuisines, dish.cuisine, weight);
    addWeight(flavors, dish.flavor, weight);
    addWeight(dishTypes, dish.dishType, weight);
    // 只记前 3 个食材（近似主料），避免调味料噪音
    (dish.ingredients || []).slice(0, 3).forEach(ing => {
      addWeight(ingredients, ing?.name, weight);
    });
  });

  profile.cuisines = cuisines;
  profile.flavors = flavors;
  profile.dishTypes = dishTypes;
  // 食材 map 防膨胀：只保留权重 Top 60
  const sortedIngs = Object.entries(ingredients).sort((a, b) => b[1] - a[1]).slice(0, 60);
  profile.ingredients = Object.fromEntries(sortedIngs);
  profile.eventCount = (profile.eventCount || 0) + 1;
  await profile.save();
}

// ========== 菜品热度分（带时间衰减） ==========
let dishScoreCache = { map: null, at: 0 };
const DISH_SCORE_TTL = 5 * 60 * 1000;

/**
 * 计算菜品级热度分
 * @returns {Promise<Map<string, number>>} key 为 `${recipeId}:${dishIndex}`
 */
async function getDishScores() {
  if (dishScoreCache.map && Date.now() - dishScoreCache.at < DISH_SCORE_TTL) {
    return dishScoreCache.map;
  }

  const scores = new Map();
  try {
    const events = await BehaviorEvent.find({});
    const now = Date.now();
    for (const ev of events) {
      const weight = EVENT_WEIGHTS[ev.eventType];
      if (!weight || !ev.recipeId) continue;
      const ageDays = Math.max(0, (now - new Date(ev.createdAt).getTime()) / 86400000);
      const decay = Math.pow(0.9, ageDays / 7);
      // 菜谱级事件（dishIndex=-1）均摊到已知菜品上：先记菜谱级，最后展开
      const key = ev.dishIndex >= 0 ? `${ev.recipeId}:${ev.dishIndex}` : `${ev.recipeId}:*`;
      scores.set(key, (scores.get(key) || 0) + weight * decay);
    }

    // 展开菜谱级分数到各菜品
    for (const [key, score] of [...scores.entries()]) {
      if (!key.endsWith(':*')) continue;
      scores.delete(key);
      const recipeId = key.slice(0, -2);
      const recipe = await Recipe.findOne({ _id: recipeId });
      const dishCount = recipe?.content?.dishes?.length || 1;
      for (let i = 0; i < dishCount; i++) {
        const dKey = `${recipeId}:${i}`;
        scores.set(dKey, (scores.get(dKey) || 0) + score / dishCount);
      }
    }

    dishScoreCache = { map: scores, at: Date.now() };
  } catch (e) {
    console.warn('[Behavior] 热度计算失败:', e.message);
  }
  return scores;
}

/**
 * 取某道菜的当前热度分
 */
async function getDishScore(recipeId, dishIndex) {
  const scores = await getDishScores();
  return scores.get(`${recipeId}:${dishIndex}`) || 0;
}

// ========== 口味画像 → 可读摘要（注入生成 prompt） ==========
function topKeys(map, n = 3) {
  return Object.entries(map || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}

function buildTasteSummary(profile) {
  if (!profile || (profile.eventCount || 0) === 0) return '';
  const parts = [];
  const f = topKeys(profile.flavors);
  if (f.length) parts.push(`口味偏${f.join('、')}`);
  const c = topKeys(profile.cuisines);
  if (c.length) parts.push(`喜欢${c.join('、')}菜`);
  const d = topKeys(profile.dishTypes);
  if (d.length) parts.push(`常做${d.join('、')}`);
  return parts.join('；');
}

module.exports = { trackEvent, updateTasteProfile, getDishScores, getDishScore, EVENT_WEIGHTS, buildTasteSummary };
