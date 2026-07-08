const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Subscription = require('../models/Subscription');
const { TEMPLATE_IDS } = require('../utils/wxSubscribe');

const router = express.Router();

router.use(auth);

/**
 * POST /api/message/subscribe
 * 前端调用 uni.requestSubscribeMessage 后，将结果上报给后端
 * body: { templateType: 'activity' | 'booking_result', accepted: true/false }
 */
router.post('/subscribe', asyncHandler(async (req, res) => {
  const { templateType, accepted } = req.body;

  const templateIdMap = {
    activity: TEMPLATE_IDS.ACTIVITY_NOTICE,
    booking_result: TEMPLATE_IDS.BOOKING_RESULT
  };

  const templateId = templateIdMap[templateType];
  if (!templateId) {
    return res.status(400).json({ success: false, errMsg: '未知的模板类型' });
  }

  if (!accepted) {
    return res.json({ success: true, data: { message: '用户拒绝订阅' } });
  }

  // 增加可用订阅次数
  const sub = await Subscription.findOneAndUpdate(
    { userId: req.userId, templateId },
    {
      $inc: { availableCount: 1, totalSubscribed: 1 },
      $setOnInsert: { userId: req.userId, templateId }
    },
    { upsert: true, new: true }
  );

  console.log('[订阅] 用户授权成功, userId:', req.userId, 'templateType:', templateType, '可用次数:', sub.availableCount);

  res.json({ success: true, data: { availableCount: sub.availableCount } });
}));

/**
 * GET /api/message/subscription-status
 * 查询当前用户的订阅状态
 */
router.get('/subscription-status', asyncHandler(async (req, res) => {
  const subs = await Subscription.find({ userId: req.userId });
  const status = {};
  for (const sub of subs) {
    if (sub.templateId === TEMPLATE_IDS.ACTIVITY_NOTICE) {
      status.activity = sub.availableCount;
    } else if (sub.templateId === TEMPLATE_IDS.BOOKING_RESULT) {
      status.booking_result = sub.availableCount;
    }
  }
  res.json({ success: true, data: status });
}));

module.exports = router;
