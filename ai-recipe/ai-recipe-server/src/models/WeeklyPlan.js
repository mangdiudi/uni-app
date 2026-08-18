const { createModel } = require('../utils/fileDb');

/**
 * 用餐计划（v6：单天计划，每餐为数组，可手动加菜；兼容 v4 天级单餐 / v5 对象+dinnerSide 结构）
 * days: [{ date: 'YYYY-MM-DD', meals: { lunch: [entry], dinner: [entry] } }]
 *   entry: {recipeId, dishIndex, reason} | {manual:true, reason, manualDish:{...}}
 * generatedBy: 'ai'（大模型规划） | 'fallback'（加权随机兜底）
 * weekStart 保留近 3 天历史用于跨期防重，超窗自动清理
 */
module.exports = createModel('WeeklyPlan', {
  defaults: {
    userId: '',
    weekStart: '',
    days: [],
    generatedBy: 'ai'
  }
});
