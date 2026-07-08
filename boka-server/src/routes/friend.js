const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Friendship = require('../models/Friendship');
const User = require('../models/User');
const Message = require('../models/Message');

const router = express.Router();

router.use(auth);

/**
 * GET /api/friend/list
 * 获取好友列表（已通过的好友）
 */
router.get('/list', asyncHandler(async (req, res) => {
  const friendships = await Friendship.find({
    $or: [{ requester: req.userId }, { recipient: req.userId }],
    status: 'accepted'
  }).populate('requester recipient', 'nickName avatarUrl');

  const friends = friendships.map(f => {
    const friendUser = f.requester._id.toString() === req.userId.toString() ? f.recipient : f.requester;
    return {
      _id: friendUser._id,
      nickName: friendUser.nickName,
      avatarUrl: friendUser.avatarUrl
    };
  });

  res.json({ success: true, data: friends });
}));

/**
 * GET /api/friend/requests
 * 获取收到的好友请求列表
 */
router.get('/requests', asyncHandler(async (req, res) => {
  const requests = await Friendship.find({
    recipient: req.userId,
    status: 'pending'
  }).populate('requester', 'nickName avatarUrl');

  const list = requests.map(r => ({
    _id: r._id,
    from: {
      _id: r.requester._id,
      nickName: r.requester.nickName,
      avatarUrl: r.requester.avatarUrl
    },
    createdAt: r.createdAt
  }));

  res.json({ success: true, data: list });
}));

/**
 * GET /api/friend/search?keyword=
 * 搜索用户（按昵称搜索，排除自己和已是好友的人）
 */
router.get('/search', asyncHandler(async (req, res) => {
  const { keyword } = req.query;
  if (!keyword || keyword.trim().length < 1) {
    return res.json({ success: true, data: [] });
  }

  // 查找已有好友关系
  const existingFriendships = await Friendship.find({
    $or: [{ requester: req.userId }, { recipient: req.userId }]
  });
  const existingIds = new Set([
    ...existingFriendships.map(f => f.requester.toString()),
    ...existingFriendships.map(f => f.recipient.toString()),
    req.userId
  ]);

  // 按昵称搜索
  const users = await User.find({
    _id: { $nin: Array.from(existingIds) },
    nickName: { $regex: keyword, $options: 'i' }
  }).limit(20);

  res.json({ success: true, data: users });
}));

/**
 * POST /api/friend/request
 * 发送好友请求
 */
router.post('/request', asyncHandler(async (req, res) => {
  const { recipientId } = req.body;
  if (!recipientId) {
    return res.status(400).json({ success: false, errMsg: '缺少对方用户ID' });
  }

  if (recipientId === req.userId) {
    return res.status(400).json({ success: false, errMsg: '不能添加自己为好友' });
  }

  // 检查是否已存在好友关系
  const existing = await Friendship.findOne({
    $or: [
      { requester: req.userId, recipient: recipientId },
      { requester: recipientId, recipient: req.userId }
    ]
  });

  if (existing) {
    if (existing.status === 'accepted') {
      return res.status(400).json({ success: false, errMsg: '你们已经是好友了' });
    }
    if (existing.status === 'pending') {
      return res.status(400).json({ success: false, errMsg: '好友请求已发送，等待对方确认' });
    }
    // 之前被拒绝过，重新发起
    existing.status = 'pending';
    existing.requester = req.userId;
    existing.recipient = recipientId;
    await existing.save();
  } else {
    await Friendship.create({
      requester: req.userId,
      recipient: recipientId,
      status: 'pending'
    });
  }

  // 发送通知消息给对方
  const requester = await User.findById(req.userId);
  await Message.create({
    userId: recipientId,
    type: 'friend',
    title: '好友请求',
    content: `${requester.nickName} 请求添加你为好友`,
    isRead: false,
    relatedId: req.userId
  });

  res.json({ success: true, message: '好友请求已发送' });
}));

/**
 * PUT /api/friend/accept/:id
 * 接受好友请求
 */
router.put('/accept/:id', asyncHandler(async (req, res) => {
  const friendship = await Friendship.findOneAndUpdate(
    { _id: req.params.id, recipient: req.userId, status: 'pending' },
    { status: 'accepted' },
    { new: true }
  );

  if (!friendship) {
    return res.status(404).json({ success: false, errMsg: '好友请求不存在或已处理' });
  }

  // 通知请求者
  const recipient = await User.findById(req.userId);
  await Message.create({
    userId: friendship.requester,
    type: 'friend',
    title: '好友请求已通过',
    content: `${recipient.nickName} 已接受你的好友请求`,
    isRead: false,
    relatedId: req.userId
  });

  res.json({ success: true, message: '已接受好友请求' });
}));

/**
 * PUT /api/friend/reject/:id
 * 拒绝好友请求
 */
router.put('/reject/:id', asyncHandler(async (req, res) => {
  const friendship = await Friendship.findOneAndUpdate(
    { _id: req.params.id, recipient: req.userId, status: 'pending' },
    { status: 'rejected' },
    { new: true }
  );

  if (!friendship) {
    return res.status(404).json({ success: false, errMsg: '好友请求不存在或已处理' });
  }

  res.json({ success: true, message: '已拒绝好友请求' });
}));

module.exports = router;
