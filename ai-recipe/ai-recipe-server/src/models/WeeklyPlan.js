const { createModel } = require('../utils/fileDb');

/**
 * 周晚餐计划（v4 新增：服务端生成 + 持久化，跨设备可查）
 * days: [{ date: 'YYYY-MM-DD', recipeId, dishIndex, reason }]
 * generatedBy: 'ai'（大模型规划） | 'fallback'（加权随机兜底）
 */
module.exports = createModel('WeeklyPlan', {
  defaults: {
    userId: '',
    weekStart: '',
    days: [],
    generatedBy: 'ai'
  }
});
