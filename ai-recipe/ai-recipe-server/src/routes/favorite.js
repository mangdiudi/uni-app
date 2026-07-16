const express = require('express');
const Favorite = require('../models/Favorite');
const Recipe = require('../models/Recipe');
const { auth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

/**
 * 收藏/取消收藏菜谱
 * POST /api/favorite/toggle
 * body: { recipeId }
 */
router.post('/toggle', auth, asyncHandler(async (req, res) => {
  const { recipeId } = req.body;
  if (!recipeId) {
    return res.status(400).json({ success: false, errMsg: '缺少 recipeId' });
  }

  const existing = await Favorite.findOne({ userId: req.userId, recipeId });
  if (existing) {
    await Favorite.deleteOne({ _id: existing._id });
    await Recipe.findByIdAndUpdate(recipeId, { $inc: { likeCount: -1 } });
    res.json({ success: true, data: { favorited: false } });
  } else {
    await Favorite.create({ userId: req.userId, recipeId });
    await Recipe.findByIdAndUpdate(recipeId, { $inc: { likeCount: 1 } });
    res.json({ success: true, data: { favorited: true } });
  }
}));

/**
 * 获取收藏列表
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

  const list = favorites.filter(f => f.recipeId).map(f => f.recipeId);
  const total = await Favorite.countDocuments({ userId: req.userId });

  res.json({
    success: true,
    data: { list, total, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 检查是否已收藏
 * GET /api/favorite/check/:recipeId
 */
router.get('/check/:recipeId', auth, asyncHandler(async (req, res) => {
  const existing = await Favorite.findOne({ userId: req.userId, recipeId: req.params.recipeId });
  res.json({ success: true, data: { favorited: !!existing } });
}));

module.exports = router;
