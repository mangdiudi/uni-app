const express = require('express');
const { auth } = require('../middleware/auth');
const { merchantGuard } = require('../middleware/featureGuard');
const { asyncHandler } = require('../middleware/errorHandler');
const Merchant = require('../models/Merchant');
const MerchantType = require('../models/MerchantType');
const Service = require('../models/Service');
const Staff = require('../models/Staff');
const Booking = require('../models/Booking');

const router = express.Router();

// 所有商家接口都受功能开关保护
router.use(auth);
router.use(merchantGuard);

/**
 * GET /api/merchant/types
 * 获取商家类型列表
 */
router.get('/types', asyncHandler(async (req, res) => {
  const types = await MerchantType.find({ status: 'active' }).sort({ sort: 1 });
  res.json({ success: true, data: types });
}));

/**
 * GET /api/merchant/list
 * 获取商家列表（支持分类筛选 + 分页）
 */
router.get('/list', asyncHandler(async (req, res) => {
  const { typeId, page = 1, pageSize = 10 } = req.query;
  const query = { status: 'active' };
  if (typeId) query.typeId = typeId;

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Merchant.find(query)
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ rating: -1 }),
    Merchant.countDocuments(query)
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * GET /api/merchant/search
 * 搜索商家
 */
router.get('/search', asyncHandler(async (req, res) => {
  const { keyword, page = 1, pageSize = 10 } = req.query;
  if (!keyword || !keyword.trim()) {
    return res.json({ success: true, data: [], total: 0 });
  }

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  // 使用正则搜索（兼容 MongoDB 社区版，不使用 $text）
  const regex = new RegExp(keyword.trim(), 'i');
  const query = {
    $or: [
      { name: regex },
      { address: regex },
      { serviceTags: regex }
    ],
    status: 'active'
  };

  const [data, total] = await Promise.all([
    Merchant.find(query)
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ rating: -1 }),
    Merchant.countDocuments(query)
  ]);

  res.json({ success: true, data, total, page: pageNum, pageSize: size });
}));

/**
 * GET /api/merchant/:id
 * 获取商家详情
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findById(req.params.id);
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在' });
  }
  res.json({ success: true, data: merchant });
}));

/**
 * GET /api/merchant/:id/services
 * 获取商家服务项目
 */
router.get('/:id/services', asyncHandler(async (req, res) => {
  const services = await Service.find({
    merchantId: req.params.id,
    status: 'active'
  }).sort({ sort: 1 });
  res.json({ success: true, data: services });
}));

/**
 * GET /api/merchant/:id/staff
 * 获取商家技师列表
 */
router.get('/:id/staff', asyncHandler(async (req, res) => {
  const staff = await Staff.find({
    merchantId: req.params.id,
    status: 'active'
  }).sort({ rating: -1 });
  res.json({ success: true, data: staff });
}));

/**
 * GET /api/merchant/:id/timeslots
 * 获取商家可用时间段
 */
router.get('/:id/timeslots', asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ success: false, errMsg: '请指定日期' });
  }

  const merchant = await Merchant.findById(req.params.id);
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在' });
  }

  // 查询该日期的已预约记录
  const bookings = await Booking.find({
    merchantId: req.params.id,
    date,
    status: { $in: ['pending', 'confirmed'] }
  });

  // 统计每个时间段的预约数
  const bookedSlots = {};
  bookings.forEach(b => {
    bookedSlots[b.time] = (bookedSlots[b.time] || 0) + 1;
  });

  const maxPerSlot = merchant.timeSlotConfig?.maxPerSlot || 5;
  const result = (merchant.timeSlots || []).map(time => ({
    time,
    max: maxPerSlot,
    booked: bookedSlots[time] || 0,
    available: maxPerSlot - (bookedSlots[time] || 0)
  }));

  res.json({ success: true, data: result });
}));

// ========== 商家管理接口 ==========

/**
 * GET /api/merchant/manage/my
 * 获取我的商家信息
 */
router.get('/manage/my', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ userId: req.userId });
  res.json({ success: true, data: merchant });
}));

/**
 * POST /api/merchant/manage/draft
 * 创建商家草稿（入驻第一步）
 */
router.post('/manage/draft', asyncHandler(async (req, res) => {
  const { name, typeId, typeName, phone, address } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, errMsg: '商家名称不能为空' });
  }

  // 检查是否已有商家
  let merchant = await Merchant.findOne({ userId: req.userId });
  if (merchant) {
    if (merchant.status === 'draft') {
      // 更新已有草稿
      Object.assign(merchant, { name, typeId, typeName, phone, address });
      await merchant.save();
      return res.json({ success: true, data: merchant });
    }
    return res.status(400).json({ success: false, errMsg: '您已提交过入驻申请' });
  }

  merchant = await Merchant.create({
    userId: req.userId,
    name, typeId, typeName, phone, address,
    status: 'draft'
  });

  res.json({ success: true, data: merchant });
}));

/**
 * PUT /api/merchant/manage/:id
 * 更新商家信息（入驻后续步骤 / 日常编辑）
 */
router.put('/manage/:id', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ _id: req.params.id, userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在或无权操作' });
  }

  const allowed = ['logo', 'images', 'serviceTags', 'description', 'timeSlots', 'timeSlotConfig', 'openTime', 'closeTime'];
  allowed.forEach(field => {
    if (req.body[field] !== undefined) {
      merchant[field] = req.body[field];
    }
  });

  // 如果是草稿状态且有 logo，提交审核
  if (merchant.status === 'draft' && merchant.logo) {
    merchant.status = 'pending';
  }

  await merchant.save();
  res.json({ success: true, data: merchant });
}));

/**
 * PUT /api/merchant/manage/info/:id
 * 更新商家基本信息
 */
router.put('/manage/info/:id', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ _id: req.params.id, userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在或无权操作' });
  }

  const fields = ['name', 'phone', 'address', 'description', 'openTime', 'closeTime', 'images'];
  fields.forEach(f => {
    if (req.body[f] !== undefined) merchant[f] = req.body[f];
  });
  await merchant.save();

  res.json({ success: true, data: merchant });
}));

// ========== 服务项目管理 ==========

/**
 * POST /api/merchant/manage/:merchantId/services
 * 添加服务项目
 */
router.post('/manage/:merchantId/services', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ _id: req.params.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在或无权操作' });
  }

  const { name, price, duration, description, image } = req.body;
  if (!name || price === undefined || !duration) {
    return res.status(400).json({ success: false, errMsg: '请填写完整的服务信息' });
  }

  const service = await Service.create({
    merchantId: merchant._id,
    name, price, duration, description: description || '', image: image || ''
  });

  res.json({ success: true, data: service });
}));

/**
 * PUT /api/merchant/manage/services/:serviceId
 * 更新服务项目
 */
router.put('/manage/services/:serviceId', asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  if (!service) {
    return res.status(404).json({ success: false, errMsg: '服务不存在' });
  }

  const merchant = await Merchant.findOne({ _id: service.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  const allowed = ['name', 'price', 'duration', 'description', 'image', 'status', 'sort'];
  allowed.forEach(field => {
    if (req.body[field] !== undefined) service[field] = req.body[field];
  });
  await service.save();

  res.json({ success: true, data: service });
}));

/**
 * DELETE /api/merchant/manage/services/:serviceId
 * 删除服务项目
 */
router.delete('/manage/services/:serviceId', asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  if (!service) {
    return res.status(404).json({ success: false, errMsg: '服务不存在' });
  }

  const merchant = await Merchant.findOne({ _id: service.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  await Service.deleteOne({ _id: service._id });
  res.json({ success: true });
}));

// ========== 技师管理 ==========

/**
 * POST /api/merchant/manage/:merchantId/staff
 * 添加技师
 */
router.post('/manage/:merchantId/staff', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ _id: req.params.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '商家不存在或无权操作' });
  }

  const { name, title, phone, description, image, tags } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, errMsg: '技师姓名不能为空' });
  }

  const staff = await Staff.create({
    merchantId: merchant._id,
    name, title: title || '', phone: phone || '',
    description: description || '', image: image || '',
    tags: tags || []
  });

  res.json({ success: true, data: staff });
}));

/**
 * PUT /api/merchant/manage/staff/:staffId
 * 更新技师
 */
router.put('/manage/staff/:staffId', asyncHandler(async (req, res) => {
  const staff = await Staff.findById(req.params.staffId);
  if (!staff) {
    return res.status(404).json({ success: false, errMsg: '技师不存在' });
  }

  const merchant = await Merchant.findOne({ _id: staff.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  const allowed = ['name', 'title', 'phone', 'description', 'image', 'tags', 'status'];
  allowed.forEach(field => {
    if (req.body[field] !== undefined) staff[field] = req.body[field];
  });
  await staff.save();

  res.json({ success: true, data: staff });
}));

/**
 * DELETE /api/merchant/manage/staff/:staffId
 * 删除技师
 */
router.delete('/manage/staff/:staffId', asyncHandler(async (req, res) => {
  const staff = await Staff.findById(req.params.staffId);
  if (!staff) {
    return res.status(404).json({ success: false, errMsg: '技师不存在' });
  }

  const merchant = await Merchant.findOne({ _id: staff.merchantId, userId: req.userId });
  if (!merchant) {
    return res.status(403).json({ success: false, errMsg: '无权操作' });
  }

  await Staff.deleteOne({ _id: staff._id });
  res.json({ success: true });
}));

// ========== 商家端预约管理 ==========

/**
 * GET /api/merchant/manage/bookings
 * 获取商家预约列表
 */
router.get('/manage/bookings', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '未找到商家信息' });
  }

  const { status, page = 1, pageSize = 10 } = req.query;
  const query = { merchantId: merchant._id };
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

  res.json({ success: true, data, total });
}));

/**
 * GET /api/merchant/manage/stats
 * 获取商家今日统计
 */
router.get('/manage/stats', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findOne({ userId: req.userId });
  if (!merchant) {
    return res.status(404).json({ success: false, errMsg: '未找到商家信息' });
  }

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const todayBookings = await Booking.find({ merchantId: merchant._id, date: todayStr });

  const stats = {
    todayTotal: todayBookings.length,
    pending: todayBookings.filter(b => b.status === 'pending').length,
    confirmed: todayBookings.filter(b => b.status === 'confirmed').length,
    completed: todayBookings.filter(b => b.status === 'completed').length
  };

  res.json({ success: true, data: stats });
}));

module.exports = router;
