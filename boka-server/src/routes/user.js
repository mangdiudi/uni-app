const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const User = require('../models/User');

const router = express.Router();

/**
 * GET /api/user/profile
 * 获取用户资料
 */
router.get('/profile', auth, asyncHandler(async (req, res) => {
  const user = req.user.toObject();
  // 头像 URL 拼接完整地址
  if (user.avatarUrl && !user.avatarUrl.startsWith('http')) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    user.avatarUrl = baseUrl + user.avatarUrl;
  }
  res.json({ success: true, data: user });
}));

/**
 * PUT /api/user/profile
 * 更新用户资料
 */
router.put('/profile', auth, asyncHandler(async (req, res) => {
  const { nickName, avatarUrl, phone, gender } = req.body;
  const updateData = {};

  if (nickName !== undefined) updateData.nickName = nickName;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
  if (phone !== undefined) updateData.phone = phone;
  if (gender !== undefined) updateData.gender = gender;

  const user = await User.findByIdAndUpdate(
    req.userId,
    { $set: updateData },
    { new: true, runValidators: true }
  );

  res.json({ success: true, data: user });
}));

/**
 * GET /api/user/stats
 * 获取用户统计数据
 */
router.get('/stats', auth, asyncHandler(async (req, res) => {
  const Booking = require('../models/Booking');
  const Message = require('../models/Message');
  const Friendship = require('../models/Friendship');

  const [bookingCount, friendCount] = await Promise.all([
    Booking.countDocuments({ userId: req.userId }),
    Friendship.countDocuments({
      $or: [{ requester: req.userId }, { recipient: req.userId }],
      status: 'accepted'
    })
  ]);

  res.json({
    success: true,
    data: {
      bookingCount,
      friendCount,
      favoriteCount: 0 // 收藏功能待扩展
    }
  });
}));

module.exports = router;
