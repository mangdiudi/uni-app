const express = require('express');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const UserTasteProfile = require('../models/UserTasteProfile');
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
 * 每日签到（v4 配额：+1/天，连签 7 天额外 +2，免费次数封顶 15）
 * POST /api/user/checkin
 */
const CHECKIN_MAX_COUNT = 15;

router.post('/checkin', auth, asyncHandler(async (req, res) => {
  const user = req.user;
  const now = new Date();
  const today = now.toDateString();

  // 检查今天是否已签到
  const lastCheckin = user.get('lastCheckinDate');
  if (lastCheckin && new Date(lastCheckin).toDateString() === today) {
    return res.status(400).json({ success: false, errMsg: '今天已经签到过了' });
  }

  // 连签判定：上次签到是昨天 → 连签数 +1，否则重置为 1
  let streak = 1;
  if (lastCheckin) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (new Date(lastCheckin).toDateString() === yesterday.toDateString()) {
      streak = (user.get('checkinStreak') || 0) + 1;
    }
  }

  let gained = 1;
  if (streak > 0 && streak % 7 === 0) gained += 2; // 每连签满 7 天额外奖励

  user.freeCount = Math.min((user.freeCount || 0) + gained, CHECKIN_MAX_COUNT);
  user.set('lastCheckinDate', now);
  user.set('checkinStreak', streak);
  await user.save();

  res.json({
    success: true,
    data: {
      freeCount: user.freeCount,
      streak,
      message: gained > 1
        ? `签到成功，连签 ${streak} 天奖励 ${gained} 次生成机会`
        : '签到成功，获得 1 次免费生成机会'
    }
  });
}));

/**
 * AI 口味画像（“AI 眼中的你”）
 * GET /api/user/taste-profile
 * 返回 top 标签 + 学习进度 + 一句话总结，供前端展示
 */
router.get('/taste-profile', auth, asyncHandler(async (req, res) => {
  const profile = await UserTasteProfile.findOne({ userId: req.userId });
  const top = (map, n) => Object.entries(map || {})
    .filter(([name]) => name)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, weight]) => ({ name, weight }));

  const cuisines = top(profile?.cuisines, 3);
  const flavors = top(profile?.flavors, 3);
  const dishTypes = top(profile?.dishTypes, 3);
  const ingredients = top(profile?.ingredients, 5);
  const eventCount = profile?.eventCount || 0;

  let level = '初识';
  if (eventCount >= 30) level = '懂你';
  else if (eventCount >= 10) level = '熟悉';

  const parts = [];
  if (cuisines.length) parts.push(`偏爱${cuisines.map(c => c.name).join('、')}`);
  if (flavors.length) parts.push(`口味${flavors.map(f => f.name).join('、')}`);
  if (dishTypes.length) parts.push(`喜欢${dishTypes.map(d => d.name).join('、')}`);
  if (ingredients.length) parts.push(`常做${ingredients.map(i => i.name).join('、')}`);
  const summary = parts.length ? `AI 发现你${parts.join('，')}` : '';

  res.json({
    success: true,
    data: {
      hasData: eventCount > 0,
      eventCount,
      level,
      summary,
      cuisines,
      flavors,
      dishTypes,
      ingredients
    }
  });
}));

module.exports = router;
