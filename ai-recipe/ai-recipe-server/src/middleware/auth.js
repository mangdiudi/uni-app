const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * JWT 鉴权中间件（必须登录）
 */
const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, errMsg: '未登录，请先登录' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);
    if (!user || user.deletedAt) {
      return res.status(401).json({ success: false, errMsg: '用户不存在' });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, errMsg: 'Token 已过期，请重新登录' });
    }
    return res.status(401).json({ success: false, errMsg: '无效的 Token' });
  }
};

/**
 * 可选鉴权中间件（有 token 就解析，没有也放行）
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      if (user && !user.deletedAt) {
        req.user = user;
        req.userId = user._id;
      }
    }
  } catch (err) {
    // 忽略错误，不阻断请求
  }
  next();
};

/**
 * 管理员鉴权中间件（admin 与 super_admin 均放行）
 */
const adminOnly = (req, res, next) => {
  if (!req.user || !['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, errMsg: '需要管理员权限' });
  }
  next();
};

// re-export asyncHandler for convenience (defined in errorHandler)
const { asyncHandler } = require('./errorHandler');

module.exports = { auth, optionalAuth, adminOnly, asyncHandler };
