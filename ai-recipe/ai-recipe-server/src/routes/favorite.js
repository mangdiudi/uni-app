const express = require('express');
const Favorite = require('../models/Favorite');
const Recipe = require('../models/Recipe');
const { auth, asyncHandler } = require('../middleware/auth');
const { trackEvent } = require('../utils/behavior');

const router = express.Router();

/**
 * 收藏/取消收藏菜谱（精确到具体哪道菜）
 * POST /api/favorite/toggle
 * body: { recipeId, dishIndex }
 */
router.post('/toggle', auth, asyncHandler(async (req, res) => {
  const { recipeId, dishIndex = 0 } = req.body;
  if (!recipeId) {
    return res.status(400).json({ success: false, errMsg: '缺少 recipeId' });
  }

  const existing = await Favorite.findOne({ userId: req.userId, recipeId, dishIndex });
  if (existing) {
    await Favorite.deleteOne({ _id: existing._id });
    await Recipe.findByIdAndUpdate(recipeId, { $inc: { likeCount: -1 } });
    trackEvent({ userId: req.userId, recipeId, dishIndex: Number(dishIndex), eventType: 'unfavorite', source: 'favorite' });
    res.json({ success: true, data: { favorited: false } });
  } else {
    await Favorite.create({ userId: req.userId, recipeId, dishIndex });
    await Recipe.findByIdAndUpdate(recipeId, { $inc: { likeCount: 1 } });
    trackEvent({ userId: req.userId, recipeId, dishIndex: Number(dishIndex), eventType: 'favorite', source: 'favorite' });
    res.json({ success: true, data: { favorited: true } });
  }
}));

/**
 * 获取收藏列表（返回每道菜对应的 dishIndex）
 * GET /api/favorite/list
 */
router.get('/list', auth, asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  const favorites = await Favorite.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(pageSize))
    .populate({
      path: 'recipeId',
      match: { deletedAt: null }
    });

  // 保留 dishIndex 信息，供前端精确展示（fileDb 返回的是纯对象，直接展开即可）
  const list = favorites
    .filter(f => f.recipeId)
    .map(f => ({ ...f.recipeId, _dishIndex: f.dishIndex || 0 }));
  const total = await Favorite.countDocuments({ userId: req.userId });

  res.json({
    success: true,
    data: { list, total, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 检查是否已收藏（精确到具体哪道菜）
 * GET /api/favorite/check/:recipeId?dishIndex=0
 */
router.get('/check/:recipeId', auth, asyncHandler(async (req, res) => {
  const { dishIndex = 0 } = req.query;
  const existing = await Favorite.findOne({ userId: req.userId, recipeId: req.params.recipeId, dishIndex: Number(dishIndex) });
  res.json({ success: true, data: { favorited: !!existing } });
}));

module.exports = router;
