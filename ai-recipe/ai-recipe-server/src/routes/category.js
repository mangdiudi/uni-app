const express = require('express');
const Category = require('../models/Category');
const Recipe = require('../models/Recipe');
const { auth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

/**
 * 获取小程序展示的分类（公开接口）
 * 只返回 enabled=true 且未删除的前 4 个（按 sort 升序）
 * GET /api/category/list
 */
router.get('/list', asyncHandler(async (req, res) => {
  const list = await Category.find({ enabled: true, deletedAt: null }).sort({ sort: 1, createdAt: 1 });
  res.json({ success: true, data: list.slice(0, 4) });
}));

/**
 * 获取所有分类（含禁用，管理后台用）
 * GET /api/category/all
 */
router.get('/all', auth, asyncHandler(async (req, res) => {
  const list = await Category.find({ deletedAt: null }).sort({ sort: 1, createdAt: 1 });
  res.json({ success: true, data: list });
}));

/**
 * 新增分类
 * POST /api/category
 */
router.post('/', auth, asyncHandler(async (req, res) => {
  const { name, icon, image, sort, enabled } = req.body;
  if (!name) return res.status(400).json({ success: false, errMsg: '分类名称不能为空' });

  // 同名检查
  const exist = await Category.findOne({ name, deletedAt: null });
  if (exist) return res.status(400).json({ success: false, errMsg: '分类名已存在' });

  const cat = await Category.create({
    name,
    icon: icon || '',
    image: image || '',
    sort: sort !== undefined ? Number(sort) : 0,
    enabled: enabled !== false
  });
  res.json({ success: true, data: cat });
}));

/**
 * 更新分类
 * PUT /api/category/:id
 */
router.put('/:id', auth, asyncHandler(async (req, res) => {
  const { name, icon, image, sort, enabled } = req.body;
  const update = {};
  if (name !== undefined) {
    // 同名检查
    const exist = await Category.findOne({ name, deletedAt: null });
    if (exist && String(exist._id) !== String(req.params.id)) {
      return res.status(400).json({ success: false, errMsg: '分类名已存在' });
    }
    update.name = name;
  }
  if (icon !== undefined) update.icon = icon;
  if (image !== undefined) update.image = image;
  if (sort !== undefined) update.sort = Number(sort);
  if (enabled !== undefined) update.enabled = enabled;

  const cat = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!cat) return res.status(404).json({ success: false, errMsg: '分类不存在' });

  res.json({ success: true, data: cat });
}));

/**
 * 删除分类（软删除，需检查是否有关联菜谱）
 * DELETE /api/category/:id
 */
router.delete('/:id', auth, asyncHandler(async (req, res) => {
  // 检查是否有关联菜谱
  const relatedCount = await Recipe.countDocuments({ categoryId: req.params.id, deletedAt: null });
  if (relatedCount > 0) {
    return res.status(400).json({
      success: false,
      errMsg: `该分类下还有 ${relatedCount} 个菜谱，请先迁移或删除菜谱`
    });
  }

  const cat = await Category.findByIdAndUpdate(
    req.params.id,
    { deletedAt: new Date().toISOString() },
    { new: true }
  );
  if (!cat) return res.status(404).json({ success: false, errMsg: '分类不存在' });

  res.json({ success: true, data: { _id: cat._id, deletedAt: cat.deletedAt } });
}));

module.exports = router;
