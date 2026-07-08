const express = require('express');
const { auth, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const FeatureFlag = require('../models/FeatureFlag');
const User = require('../models/User');

const router = express.Router();

router.use(auth);
router.use(adminOnly);

/**
 * GET /api/admin/features
 * 获取功能开关状态
 */
router.get('/features', asyncHandler(async (req, res) => {
  const flags = await FeatureFlag.getFlags();
  res.json({ success: true, data: flags });
}));

/**
 * PUT /api/admin/features
 * 更新功能开关
 */
router.put('/features', asyncHandler(async (req, res) => {
  const { merchantEnabled } = req.body;
  let flags = await FeatureFlag.findOne();
  if (!flags) {
    flags = new FeatureFlag();
  }

  if (merchantEnabled !== undefined) {
    flags.merchantEnabled = merchantEnabled;
  }

  await flags.save();
  res.json({ success: true, data: flags });
}));

/**
 * GET /api/admin/users
 * 获取用户列表
 */
router.get('/users', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20, role } = req.query;
  const query = {};
  if (role) query.role = role;

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(100, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    User.find(query)
      .select('-openid')
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    User.countDocuments(query)
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * PUT /api/admin/users/:id/role
 * 修改用户角色
 */
router.put('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'merchant', 'admin'].includes(role)) {
    return res.status(400).json({ success: false, errMsg: '无效的角色' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { role } },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({ success: false, errMsg: '用户不存在' });
  }

  res.json({ success: true, data: user });
}));

module.exports = router;
