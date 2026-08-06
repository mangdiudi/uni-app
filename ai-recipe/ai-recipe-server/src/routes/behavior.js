const express = require('express');
const { auth, asyncHandler } = require('../middleware/auth');
const { trackEvent } = require('../utils/behavior');

const router = express.Router();

/**
 * 行为事件上报（v4 新增，纯增量接口，旧版小程序不调用）
 * POST /api/behavior/report
 * body: { eventType, recipeId?, dishIndex?, source?, meta? }
 * 用于前端侧事件：draw_skip（抽卡跳过）、search（搜索词）、copy_shopping 等
 * generate/view/favorite 等由后端对应链路自动落库，前端无需重复上报
 */
router.post('/report', auth, asyncHandler(async (req, res) => {
  const { eventType, recipeId, dishIndex, source, meta } = req.body || {};

  if (!eventType) {
    return res.status(400).json({ success: false, errMsg: '缺少 eventType' });
  }

  const recorded = await trackEvent({
    userId: req.userId,
    recipeId: recipeId || '',
    dishIndex: dishIndex !== undefined ? Number(dishIndex) : -1,
    eventType,
    source: source || '',
    meta: meta && typeof meta === 'object' ? meta : {}
  });

  res.json({ success: true, data: { recorded } });
}));

module.exports = router;
