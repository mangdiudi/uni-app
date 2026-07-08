const express = require('express');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

/**
 * POST /api/auth/wx-login
 * 微信登录：用 code 换取 openid，生成 JWT
 */
router.post('/wx-login', asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ success: false, errMsg: '缺少登录 code' });
  }

  let openid;
  try {
    // 调用微信 code2Session 接口
    const wxRes = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    if (wxRes.data.errcode) {
      return res.status(400).json({
        success: false,
        errMsg: `微信登录失败: ${wxRes.data.errmsg}`
      });
    }
    openid = wxRes.data.openid;
  } catch (err) {
    console.error('微信登录请求失败:', err.message);
    return res.status(500).json({ success: false, errMsg: '微信登录服务暂不可用' });
  }

  if (!openid) {
    return res.status(400).json({ success: false, errMsg: '获取 openid 失败' });
  }

  // 查找或创建用户
  let user = await User.findOne({ openid });
  if (!user) {
    user = await User.create({ openid, nickName: '微信用户' });
  }

  // 生成 JWT
  const token = jwt.sign(
    { userId: user._id, openid: user.openid, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  res.json({
    success: true,
    data: {
      token,
      userInfo: {
        _id: user._id,
        nickName: user.nickName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        gender: user.gender,
        role: user.role
      }
    }
  });
}));

/**
 * GET /api/auth/me
 * 获取当前登录用户信息
 */
router.get('/me', auth, asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
}));

/**
 * POST /api/auth/dev-login
 * 开发环境快速登录（仅开发模式）
 */
router.post('/dev-login', asyncHandler(async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(404).json({ success: false, errMsg: '接口不存在' });
  }

  const { openid = 'dev_user_001', nickName = '开发者' } = req.body;

  let user = await User.findOne({ openid });
  if (!user) {
    user = await User.create({ openid, nickName, role: 'admin' });
  }

  const token = jwt.sign(
    { userId: user._id, openid: user.openid, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  res.json({
    success: true,
    data: {
      token,
      userInfo: {
        _id: user._id,
        nickName: user.nickName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        gender: user.gender,
        role: user.role
      }
    }
  });
}));

module.exports = router;
