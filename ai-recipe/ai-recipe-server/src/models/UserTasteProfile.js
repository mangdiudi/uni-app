const { createModel } = require('../utils/fileDb');

/**
 * 用户口味画像（由行为事件增量聚合而来，供个性化推荐打分）
 * 各 map 结构：{ 标签: 累计权重 }
 */
module.exports = createModel('UserTasteProfile', {
  defaults: {
    userId: '',
    cuisines: {},
    flavors: {},
    dishTypes: {},
    cookMethods: {},
    ingredients: {},
    // 近期做过的菜名（新→旧，供生成时防重复推荐）
    recentDishes: [],
    // 近期跳过/不感兴趣的菜名（负反馈，生成时规避同类）
    skippedDishes: [],
    eventCount: 0,
    // “AI 眼中的你”润色文案缓存（LLM 生成，行为累积或超时后重新生成）
    aiSummary: '',
    aiSummaryAt: 0,
    aiSummaryEventCount: 0
  }
});
