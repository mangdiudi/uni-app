const express = require('express');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const { auth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

/**
 * 获取用户信息
 * GET /api/user/profile
 */
router.get('/profile', auth, asyncHandler(async (req, res) => {
  const user = req.user;
  res.json({
    success: true,
    data: {
      _id: user._id,
      nickName: user.nickName,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      vipLevel: user.vipLevel,
      vipExpireAt: user.vipExpireAt,
      freeCount: user.freeCount,
      role: user.role
    }
  });
}));

/**
 * 获取用户健康档案
 * GET /api/user/health-profile
 */
router.get('/health-profile', auth, asyncHandler(async (req, res) => {
  let profile = await UserProfile.findOne({ userId: req.userId });
  if (!profile) {
    profile = await UserProfile.create({ userId: req.userId });
  }
  res.json({ success: true, data: profile });
}));

/**
 * 更新用户健康档案
 * PUT /api/user/health-profile
 */
router.put('/health-profile', auth, asyncHandler(async (req, res) => {
  const {
    height, weight, age, gender,
    allergies, dietaryRestrictions, healthConditions,
    cookingLevel, targetGoal
  } = req.body;

  const updateData = {};
  if (height !== undefined) updateData.height = height;
  if (weight !== undefined) updateData.weight = weight;
  if (age !== undefined) updateData.age = age;
  if (gender !== undefined) updateData.gender = gender;
  if (allergies !== undefined) updateData.allergies = allergies;
  if (dietaryRestrictions !== undefined) updateData.dietaryRestrictions = dietaryRestrictions;
  if (healthConditions !== undefined) updateData.healthConditions = healthConditions;
  if (cookingLevel !== undefined) updateData.cookingLevel = cookingLevel;
  if (targetGoal !== undefined) updateData.targetGoal = targetGoal;

  const profile = await UserProfile.findOneAndUpdate(
    { userId: req.userId },
    updateData,
    { new: true, upsert: true }
  );

  res.json({ success: true, data: profile });
}));

/**
 * 每日签到
 * POST /api/user/checkin
 */
router.post('/checkin', auth, asyncHandler(async (req, res) => {
  const user = req.user;
  const today = new Date().toDateString();

  // 检查今天是否已签到（用 freeCount 上次更新时间粗略判断）
  const lastCheckin = user.get('lastCheckinDate');
  if (lastCheckin && new Date(lastCheckin).toDateString() === today) {
    return res.status(400).json({ success: false, errMsg: '今天已经签到过了' });
  }

  user.freeCount += 1;
  user.set('lastCheckinDate', new Date());
  await user.save();

  res.json({
    success: true,
    data: {
      freeCount: user.freeCount,
      message: '签到成功，获得 1 次免费生成机会'
    }
  });
}));

module.exports = router;
