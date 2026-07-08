const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Booking = require('../models/Booking');
const Merchant = require('../models/Merchant');
const Message = require('../models/Message');
const User = require('../models/User');
const { sendActivityNotice, sendBookingResultNotice } = require('../utils/wxSubscribe');

const router = express.Router();

router.use(auth);

/**
 * POST /api/booking
 * 创建预约
 */
router.post('/', asyncHandler(async (req, res) => {
  const {
    type, title, merchantId, merchantName,
    serviceName, staffName, date, time,
    activityType, activityIcon, participants, remark,
    locationName, locationAddress, latitude, longitude,
    costMode, reminder
  } = req.body;

  if (!type || !date || !time) {
    return res.status(400).json({ success: false, errMsg: '缺少必要参数' });
  }

  const booking = await Booking.create({
    userId: req.userId,
    type,
    title: title || '',
    merchantId: merchantId || null,
    merchantName: merchantName || '',
    serviceName: serviceName || '',
    staffName: staffName || '',
    activityType: activityType || '',
    activityIcon: activityIcon || '',
    locationName: locationName || '',
    locationAddress: locationAddress || '',
    latitude: latitude || null,
    longitude: longitude || null,
    costMode: costMode || 'aa',
    reminder: reminder || '',
    participants: participants || [],
    date,
    time,
    remark: remark || '',
    status: 'pending',
    statusText: '待确认'
  });

  // 如果是好友预约，发通知给参与者
  if (type === 'friend' && participants && participants.length > 0) {
    try {
      const creator = await User.findById(req.userId);
      const creatorName = creator ? creator.nickName : '好友';
      for (const p of participants) {
        if (p.userId) {
          await Message.create({
            userId: p.userId,
            type: 'booking',
            title: '好友邀请',
            content: `${creatorName} 邀请你参加「${title || activityType || '活动'}」`,
            isRead: false,
            relatedId: String(booking._id)
          });
        }
      }
    } catch (msgErr) {
      console.error('发送参与者通知失败:', msgErr.message);
    }
  }


  // 微信订阅消息：通知被邀请的好友
  if (type === 'friend' && participants && participants.length > 0) {
    for (const p of participants) {
      if (p.userId) {
        try {
          const invitee = await User.findById(p.userId);
          if (invitee && invitee.openid) {
            const creator = await User.findById(req.userId);
            const creatorName = creator ? creator.nickName : '好友';
            await sendActivityNotice(invitee, booking, creatorName);
          }
        } catch (e) {
          console.error('发送微信订阅消息失败:', e.message);
        }
      }
    }
  }

  // 如果是商家预约，发送通知给商家
  if (type === 'merchant' && merchantId) {
    try {
      const merchant = await Merchant.findById(merchantId);
      if (merchant) {
        await Message.create({
          userId: merchant.userId,
          type: 'booking',
          title: '新预约提醒',
          content: `您有一个新的预约，请及时处理`,
          isRead: false,
          relatedId: String(booking._id)
        });
      }
    } catch (msgErr) {
      console.error('发送商家通知失败:', msgErr.message);
    }
  }

  res.json({ success: true, data: booking });
}));

/**
 * GET /api/booking/list
 * 获取当前用户的预约列表（我创建的）
 */
router.get('/list', asyncHandler(async (req, res) => {
  const { status, page = 1, pageSize = 10 } = req.query;
  const query = { userId: req.userId };
  if (status && status !== 'all') query.status = status;

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Booking.find(query)
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    Booking.countDocuments(query)
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * GET /api/booking/invited
 * 获取我被邀请参加的预约列表
 */
router.get('/invited', asyncHandler(async (req, res) => {
  const { status, page = 1, pageSize = 10 } = req.query;
  const query = { 'participants.userId': req.userId };
  if (status && status !== 'all') query.status = status;

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Booking.find(query)
      .populate('userId', 'nickName avatarUrl')
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    Booking.countDocuments(query)
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * PUT /api/booking/:id/status
 * 更新预约状态（商家端使用）
 */
router.put('/:id/status', asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ success: false, errMsg: '无效的预约状态' });
  }

  const statusTextMap = {
    confirmed: '已确认',
    completed: '已完成',
    cancelled: '已取消'
  };

  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { $set: { status, statusText: statusTextMap[status] } },
    { new: true }
  );

  if (!booking) {
    return res.status(404).json({ success: false, errMsg: '预约不存在' });
  }

  // 发送通知给用户
  await Message.create({
    userId: booking.userId,
    type: 'booking',
    title: `预约${statusTextMap[status]}`,
    content: `您的预约已${statusTextMap[status]}`,
    isRead: false,
    relatedId: String(booking._id)
  });

  res.json({ success: true, data: booking });
}));

/**
 * PUT /api/booking/:id/respond
 * 被邀请者回应邀请（接受/拒绝）
 */
router.put('/:id/respond', asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, errMsg: '无效的回应状态' });
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ success: false, errMsg: '预约不存在' });
  }

  // 检查当前用户是否在被邀请人列表中
  const userIdStr = req.userId.toString();
  const participant = booking.participants.find(
    p => p.userId && p.userId.toString() === userIdStr
  );
  if (!participant) {
    return res.status(403).json({ success: false, errMsg: '你不在该预约的邀请列表中' });
  }

  participant.status = status;

  // 同步更新预约整体状态
  if (status === 'accepted') {
    booking.status = 'confirmed';
    booking.statusText = '已确认';
  } else if (status === 'rejected') {
    booking.status = 'cancelled';
    booking.statusText = '已取消';
  }

  await booking.save();

  // 通知预约创建者
  const responder = await User.findById(req.userId);
  const responderName = responder ? responder.nickName : '好友';
  const statusText = status === 'accepted' ? '已接受' : '已拒绝';
  await Message.create({
    userId: booking.userId,
    type: 'booking',
    title: `邀请${statusText}`,
    content: `${responderName} ${statusText}了你的邀请「${booking.title || booking.activityType || '活动'}」`,
    isRead: false,
    relatedId: String(booking._id)
  });


  // 微信订阅消息：通知预约发起方
  try {
    const creator = await User.findById(booking.userId);
    if (creator && creator.openid) {
      await sendBookingResultNotice(creator, booking, responderName, statusText);
    }
  } catch (e) {
    console.error('发送微信订阅消息失败:', e.message);
  }

  res.json({ success: true, data: booking, message: `已${statusText}邀请` });
}));

/**
 * DELETE /api/booking/:id
 * 删除预约（仅允许删除已完成或已取消的）
 */
router.delete('/:id', asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ success: false, errMsg: '预约不存在' });
  }

  // 只有自己创建的预约才能删除
  if (booking.userId.toString() !== req.userId.toString()) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  // 只允许删除已完成或已取消的预约
  if (!['completed', 'cancelled'].includes(booking.status)) {
    return res.status(400).json({ success: false, errMsg: '只允许删除已完成或已取消的预约' });
  }

  await Booking.findByIdAndDelete(req.params.id);

  res.json({ success: true, message: '已删除' });
}));

module.exports = router;
