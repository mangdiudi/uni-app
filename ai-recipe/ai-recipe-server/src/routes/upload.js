const express = require('express');
const multer = require('multer');
const path = require('path');
const { auth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

// ========== Multer 配置 ==========
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 },  // 500KB（小程序展示足够，节省服务器存储与带宽）
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 jpg/jpeg/png/webp 格式'));
    }
  }
});

/**
 * 上传图片
 * POST /api/upload/general
 */
router.post('/general', auth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, errMsg: '请选择文件' });
  }

  const url = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    data: {
      url,
      filename: req.file.filename,
      size: req.file.size
    }
  });
}));

module.exports = router;
