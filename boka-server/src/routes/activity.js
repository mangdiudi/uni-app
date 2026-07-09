const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Activity = require('../models/Activity');
const Message = require('../models/Message');
const User = require('../models/User');
const { sendBookingResultNotice } = require('../utils/wxSubscribe');

const router = express.Router();
router.use(auth);

/**
 * POST /api/activity/publish
 * 发布公开活动
 */
router.post('/publish', asyncHandler(async (req, res) => {
  const {
    title, activityType, date, time,
    locationName, locationAddress, latitude, longitude,
    maxParticipants, costMode, remark, reminder
  } = req.body;

  if (!title || !date || !time) {
    return res.status(400).json({ success: false, errMsg: '缺少必要参数' });
  }

  const activity = await Activity.create({
    userId: req.userId,
    title,
    activityType: activityType || '',
    date,
    time,
    locationName: locationName || '',
    locationAddress: locationAddress || '',
    latitude: latitude || null,
    longitude: longitude || null,
    maxParticipants: Math.max(2, Math.min(50, parseInt(maxParticipants) || 10)),
    costMode: costMode || 'aa',
    remark: remark || '',
    reminder: reminder || '',
    joiners: [{
      userId: req.userId,
      nickName: req.user.nickName || '发起人',
      avatarUrl: req.user.avatarUrl || '',
      joinedAt: new Date()
    }],
    status: 'open',
    statusText: '报名中'
  });

  res.json({ success: true, data: activity });
}));

/**
 * GET /api/activity/my/published
 * 我发布的活动列表
 */
router.get('/my/published', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 10 } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Activity.find({ userId: req.userId })
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    Activity.countDocuments({ userId: req.userId })
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * GET /api/activity/my/joined
 * 我参加的活动列表
 */
router.get('/my/joined', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 10 } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Activity.find({ 'joiners.userId': req.userId, userId: { $ne: req.userId } })
      .populate('userId', 'nickName avatarUrl')
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    Activity.countDocuments({ 'joiners.userId': req.userId, userId: { $ne: req.userId } })
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * GET /api/activity/:id
 * 获取活动详情
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id)
    .populate('userId', 'nickName avatarUrl')
    .populate('joiners.userId', 'nickName avatarUrl');

  if (!activity) {
    return res.status(404).json({ success: false, errMsg: '活动不存在' });
  }

  const hasJoined = activity.joiners.some(
    j => j.userId && j.userId._id && j.userId._id.toString() === req.userId.toString()
  );

  const isOwner = activity.userId._id.toString() === req.userId.toString();

  res.json({
    success: true,
    data: activity,
    hasJoined,
    isOwner
  });
}));

/**
 * POST /api/activity/:id/join
 * 报名参加活动
 */
router.post('/:id/join', asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) {
    return res.status(404).json({ success: false, errMsg: '活动不存在' });
  }

  if (activity.status !== 'open') {
    return res.status(400).json({ success: false, errMsg: '活动已关闭报名' });
  }

  const alreadyJoined = activity.joiners.some(
    j => j.userId && j.userId.toString() === req.userId.toString()
  );
  if (alreadyJoined) {
    return res.status(400).json({ success: false, errMsg: '你已经报名了' });
  }

  if (activity.joiners.length >= activity.maxParticipants) {
    return res.status(400).json({ success: false, errMsg: '活动人数已满' });
  }

  activity.joiners.push({
    userId: req.userId,
    nickName: req.user.nickName || '用户',
    avatarUrl: req.user.avatarUrl || '',
    joinedAt: new Date()
  });

  if (activity.joiners.length >= activity.maxParticipants) {
    activity.status = 'full';
    activity.statusText = '已满员';
  }

  await activity.save();

  const joinerName = req.user.nickName || '用户';
  try {
    await Message.create({
      userId: activity.userId,
      type: 'booking',
      title: '有人报名了你的活动',
      content: joinerName + ' 报名了「' + activity.title + '」',
      isRead: false,
      relatedId: String(activity._id)
    });

    const creator = await User.findById(activity.userId);
    if (creator && creator.openid) {
      await sendBookingResultNotice(creator, activity, joinerName, '已报名');
    }
  } catch (e) {
    console.error('发送报名通知失败:', e.message);
  }

  res.json({ success: true, data: activity, message: '报名成功' });
}));

/**
 * POST /api/activity/:id/leave
 * 取消报名
 */
router.post('/:id/leave', asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) {
    return res.status(404).json({ success: false, errMsg: '活动不存在' });
  }

  if (activity.userId.toString() === req.userId.toString()) {
    return res.status(400).json({ success: false, errMsg: '发起者不能退出自己的活动' });
  }

  const beforeCount = activity.joiners.length;
  activity.joiners = activity.joiners.filter(
    j => !(j.userId && j.userId.toString() === req.userId.toString())
  );

  if (activity.joiners.length === beforeCount) {
    return res.status(400).json({ success: false, errMsg: '你还没有报名' });
  }

  if (activity.status === 'full') {
    activity.status = 'open';
    activity.statusText = '报名中';
  }

  await activity.save();

  const leaver = await User.findById(req.userId);
  const leaverName = leaver ? leaver.nickName : '用户';
  try {
    await Message.create({
      userId: activity.userId,
      type: 'booking',
      title: '有人退出了活动',
      content: leaverName + ' 退出了「' + activity.title + '」',
      isRead: false,
      relatedId: String(activity._id)
    });
  } catch (e) {
    console.error('发送退出通知失败:', e.message);
  }

  res.json({ success: true, data: activity, message: '已退出' });
}));

/**
 * PUT /api/activity/:id/cancel
 * 取消活动（仅发起者可操作）
 */
router.put('/:id/cancel', asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) {
    return res.status(404).json({ success: false, errMsg: '活动不存在' });
  }

  if (activity.userId.toString() !== req.userId.toString()) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  activity.status = 'cancelled';
  activity.statusText = '已取消';
  await activity.save();

  try {
    for (const joiner of activity.joiners) {
      if (joiner.userId && joiner.userId.toString() !== req.userId.toString()) {
        await Message.create({
          userId: joiner.userId,
          type: 'booking',
          title: '活动已取消',
          content: '「' + activity.title + '」已被发起者取消',
          isRead: false,
          relatedId: String(activity._id)
        });
      }
    }
  } catch (e) {
    console.error('发送取消通知失败:', e.message);
  }

  res.json({ success: true, data: activity, message: '活动已取消' });
}));

module.exports = router;