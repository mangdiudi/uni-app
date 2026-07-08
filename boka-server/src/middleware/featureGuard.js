const FeatureFlag = require('../models/FeatureFlag');

/**
 * 功能开关守卫中间件
 * 检查商家模块是否启用
 */
const merchantGuard = async (req, res, next) => {
  try {
    const flags = await FeatureFlag.getFlags();
    if (!flags.merchantEnabled) {
      // 管理员不受限制
      if (req.user && req.user.role === 'admin') {
        return next();
      }
      return res.status(403).json({
        success: false,
        errMsg: '商家功能暂未开放，敬请期待'
      });
    }
    next();
  } catch (err) {
    // 开关查询失败时默认放行
    next();
  }
};

module.exports = { merchantGuard };
