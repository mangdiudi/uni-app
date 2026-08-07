const express = require('express');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');
const { auth, asyncHandler } = require('../middleware/auth');
const { hashPassword, verifyPassword } = require('../utils/password');

const router = express.Router();

/**
 * 微信登录
 * POST /api/auth/wx-login
 * body: { code, nickName?, avatarUrl? }
 * nickName/avatarUrl 为选填，由登录页 chooseAvatar / nickname input 授权后传入
 */
router.post('/wx-login', asyncHandler(async (req, res) => {
  const { code, nickName, avatarUrl } = req.body;
  if (!code) {
    return res.status(400).json({ success: false, errMsg: '缺少 code 参数' });
  }

  let openid;

  // 尝试调用微信接口获取 openid
  if (process.env.WX_APPID && !process.env.WX_APPID.startsWith('your-')) {
    try {
      const wxRes = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
        params: {
          appid: process.env.WX_APPID,
          secret: process.env.WX_SECRET,
          js_code: code,
          grant_type: 'authorization_code'
        },
        timeout: 5000
      });

      if (wxRes.data.errcode) {
        console.warn('微信接口返回错误:', wxRes.data.errmsg, '，降级为开发模式');
        openid = `dev_${code}`;
      } else {
        openid = wxRes.data.openid;
      }
    } catch (err) {
      console.warn('微信接口调用失败:', err.message, '，降级为开发模式');
      openid = `dev_${code}`;
    }
  } else {
    // 开发环境：用 code 作为 openid
    openid = `dev_${code}`;
  }

  // 查找或创建用户
  let user = await User.findOne({ openid });
  if (!user) {
    user = await User.create({
      openid,
      nickName: nickName || '微信用户',
      avatarUrl: avatarUrl || '',
      freeCount: 8   // 新用户赠送 8 次（v4 配额：撑过前 3 天习惯养成期）
    });
  } else {
    // 已存在用户：若传了新值则更新（不覆盖空值）
    const update = {};
    if (nickName && nickName !== '微信用户') update.nickName = nickName;
    if (avatarUrl) update.avatarUrl = avatarUrl;
    if (Object.keys(update).length > 0) {
      user = await User.findByIdAndUpdate(user._id, update, { new: true });
    }
  }

  // 生成 JWT
  const token = jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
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
        vipLevel: user.vipLevel,
        freeCount: user.freeCount,
        role: user.role
      }
    }
  });
}));

/**
 * 开发环境登录（无需微信 code）
 * POST /api/auth/dev-login
 * body: { nickName?, avatarUrl? }
 */
router.post('/dev-login', asyncHandler(async (req, res) => {
  const { nickName, avatarUrl } = req.body;
  const openid = `dev_${Date.now()}`;

  const user = await User.create({
    openid,
    nickName: nickName || '微信用户',
    avatarUrl: avatarUrl || '',
    freeCount: 99
  });

  const token = jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    data: {
      token,
      userInfo: {
        _id: user._id,
        nickName: user.nickName,
        avatarUrl: user.avatarUrl,
        vipLevel: user.vipLevel,
        freeCount: user.freeCount,
        role: user.role
      }
    }
  });
}));

/**
 * 管理员账号登录
 * POST /api/auth/admin-login
 * body: { username, password }
 * 安全：同 IP 连续失败 5 次锁定 10 分钟，登录成功即清零
 */
const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 10 * 60 * 1000;
const loginFails = new Map(); // ip -> { count, firstAt }

function isLoginLocked(ip) {
  const rec = loginFails.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.firstAt > LOGIN_LOCK_MS) {
    loginFails.delete(ip);
    return false;
  }
  return rec.count >= LOGIN_MAX_FAILS;
}

function recordLoginFail(ip) {
  const rec = loginFails.get(ip);
  if (!rec || Date.now() - rec.firstAt > LOGIN_LOCK_MS) {
    loginFails.set(ip, { count: 1, firstAt: Date.now() });
  } else {
    rec.count += 1;
  }
}

router.post('/admin-login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, errMsg: '请输入用户名和密码' });
  }

  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (isLoginLocked(clientIp)) {
    return res.status(429).json({ success: false, errMsg: '失败次数过多，账号已锁定 10 分钟，请稍后再试' });
  }

  const user = await User.findOne({ username, deletedAt: null });
  const check = user ? verifyPassword(user.password, password) : { ok: false, needsMigration: false };
  if (!user || !check.ok) {
    recordLoginFail(clientIp);
    return res.status(401).json({ success: false, errMsg: '用户名或密码错误' });
  }

  // 登录成功：清除失败计数
  loginFails.delete(clientIp);

  // 旧明文密码首次登录成功后懒迁移为 scrypt 哈希
  if (check.needsMigration) {
    user.password = hashPassword(password);
    await user.save();
    console.log(`[Auth] 管理员 ${username} 密码已迁移为哈希存储`);
  }

  if (user.role !== 'admin' && user.role !== 'super_admin') {
    return res.status(403).json({ success: false, errMsg: '该账号无管理后台权限' });
  }

  const token = jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    data: {
      token,
      userInfo: {
        _id: user._id,
        nickName: user.nickName,
        avatarUrl: user.avatarUrl,
        username: user.username,
        role: user.role,
        vipLevel: user.vipLevel,
        freeCount: user.freeCount
      }
    }
  });
}));

/**
 * 更新用户信息
 * PUT /api/auth/profile
 */
router.put('/profile', auth, asyncHandler(async (req, res) => {
  const { nickName, avatarUrl, phone } = req.body;
  const updateData = {};
  if (nickName !== undefined) updateData.nickName = nickName;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
  if (phone !== undefined) updateData.phone = phone;

  const user = await User.findByIdAndUpdate(
    req.userId,
    updateData,
    { new: true }
  );

  res.json({
    success: true,
    data: {
      _id: user._id,
      nickName: user.nickName,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      vipLevel: user.vipLevel,
      freeCount: user.freeCount,
      role: user.role
    }
  });
}));

module.exports = router;
