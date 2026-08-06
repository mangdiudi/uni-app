require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { errorHandler, asyncHandler } = require('./middleware/errorHandler');
const { seedData } = require('./utils/fileDb');

const app = express();
const PORT = process.env.PORT || 3000;

// ========== 中间件 ==========
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（上传的图片）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ========== 公开接口（无需鉴权） ==========

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'AI Recipe Server is running', time: new Date().toISOString() });
});

// ========== API 路由 ==========
app.use('/api/auth', require('./routes/auth'));
app.use('/api/recipe', require('./routes/recipe'));
app.use('/api/user', require('./routes/user'));
app.use('/api/favorite', require('./routes/favorite'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/category', require('./routes/category'));
app.use('/api/behavior', require('./routes/behavior')); // v4 新增：行为事件上报
app.use('/api/admin', require('./routes/admin'));

// ========== 404 处理 ==========
app.use((req, res) => {
  res.status(404).json({ success: false, errMsg: `接口不存在: ${req.method} ${req.path}` });
});

// ========== 全局错误处理 ==========
app.use(errorHandler);

// ========== 启动服务 ==========
app.listen(PORT, () => {
  // 导入种子数据
  seedData();

  console.log(`[Server] AI Recipe 服务已启动: http://localhost:${PORT}`);
  console.log(`[Server] 环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[Server] 数据库: JSON 文件持久化 (data/ 目录)`);
  console.log(`[Server] AI 模型: ${process.env.AI_MODEL || '未配置'}`);
});

