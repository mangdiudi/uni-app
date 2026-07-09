require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const { errorHandler } = require('./middleware/errorHandler');
const FeatureFlag = require('./models/FeatureFlag');
const { asyncHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// ========== 中间件 ==========
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（上传的图片）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ========== 公开接口（无需鉴权） ==========

// 获取功能开关（公开接口，前端启动时调用）
app.get('/api/features', asyncHandler(async (req, res) => {
  const flags = await FeatureFlag.getFlags();
  res.json({
    success: true,
    data: {
      merchantEnabled: flags.merchantEnabled
    }
  });
}));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Boka Server is running', time: new Date().toISOString() });
});

// ========== API 路由 ==========
app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./routes/user'));
app.use('/api/friend', require('./routes/friend'));
app.use('/api/merchant', require('./routes/merchant'));
app.use('/api/booking', require('./routes/booking'));
app.use('/api/activity', require('./routes/activity'));
app.use('/api/message', require('./routes/message'));
app.use('/api/message', require('./routes/subscribe'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/upload', require('./routes/upload'));

// ========== 404 处理 ==========
app.use((req, res) => {
  res.status(404).json({ success: false, errMsg: `接口不存在: ${req.method} ${req.path}` });
});

// ========== 全局错误处理 ==========
app.use(errorHandler);

// ========== 启动服务 ==========
const startServer = async () => {
  try {
    // 连接 MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/boka');
    console.log('[MongoDB] 连接成功');

    // 初始化功能开关（从 .env 读取）
    const flags = await FeatureFlag.getFlags();
    const envMerchant = process.env.MERCHANT_ENABLED;
    if (envMerchant !== undefined) {
      flags.merchantEnabled = envMerchant === 'true';
      await flags.save();
    }
    console.log(`[FeatureFlag] 功能开关已初始化 (merchantEnabled=${flags.merchantEnabled})`);

    // 启动 HTTP 服务
    app.listen(PORT, () => {
      console.log(`[Server] Boka 服务已启动: http://localhost:${PORT}`);
      console.log(`[Server] 环境: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    console.error('[Server] 启动失败:', err.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
