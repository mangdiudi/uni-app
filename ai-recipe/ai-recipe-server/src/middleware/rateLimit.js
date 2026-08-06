/**
 * rateLimit.js — 轻量内存限流中间件（零依赖）
 * 用于保护 AI 调用接口，防止单 IP/单用户刷量消耗算力
 * 注意：仅单进程有效，重启后窗口清零（fileDb 阶段足够）
 */

/**
 * @param {object} opts
 * @param {number} opts.max 窗口内最大请求数
 * @param {number} opts.windowMs 窗口时长（毫秒）
 * @param {string} [opts.message] 超限提示
 * @param {function} [opts.keyFn] 自定义限流键（默认按 IP）
 */
function rateLimit({ max, windowMs, message = '操作过于频繁，请稍后再试', keyFn }) {
  const hits = new Map();

  // 惰性清理过期键，避免 Map 无限增长
  setInterval(() => {
    const now = Date.now();
    for (const [key, info] of hits) {
      if (now > info.resetAt) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = keyFn ? keyFn(req) : (req.ip || req.connection?.remoteAddress || 'unknown');
    const now = Date.now();
    let info = hits.get(key);
    if (!info || now > info.resetAt) {
      info = { count: 0, resetAt: now + windowMs };
      hits.set(key, info);
    }
    info.count += 1;
    if (info.count > max) {
      return res.status(429).json({ success: false, errMsg: message, code: 'RATE_LIMITED' });
    }
    next();
  };
}

module.exports = { rateLimit };
