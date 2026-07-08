/**
 * 全局错误处理中间件
 */
const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err.message, err.stack);

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      errMsg: messages.join(', ')
    });
  }

  // Mongoose 重复键错误
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      errMsg: '数据已存在'
    });
  }

  // Mongoose CastError (无效的 ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      errMsg: '无效的 ID 格式'
    });
  }

  // 默认错误
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    errMsg: process.env.NODE_ENV === 'development'
      ? err.message
      : '服务器内部错误'
  });
};

/**
 * 异步路由包装器
 * 自动捕获 async 路由中的错误并传递给错误处理中间件
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { errorHandler, asyncHandler };
