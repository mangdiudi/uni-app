const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// multer 配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.params.type || 'general';
    const typeDir = path.join(uploadDir, type);
    if (!fs.existsSync(typeDir)) {
      fs.mkdirSync(typeDir, { recursive: true });
    }
    cb(null, typeDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const name = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|bmp)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('仅支持上传图片文件'));
    }
  }
});

/**
 * POST /api/upload/:type
 * 上传文件
 * type: avatar | merchant | staff | service | general
 */
router.post('/:type?', auth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, errMsg: '请选择文件' });
  }

  const type = req.params.type || 'general';
  const fileUrl = `/uploads/${type}/${req.file.filename}`;

  res.json({
    success: true,
    data: {
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size
    }
  });
}));

/**
 * POST /api/upload/:type/batch
 * 批量上传文件
 */
router.post('/:type?/batch', auth, upload.array('files', 9), asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, errMsg: '请选择文件' });
  }

  const type = req.params.type || 'general';
  const files = req.files.map(file => ({
    url: `/uploads/${type}/${file.filename}`,
    filename: file.filename,
    size: file.size
  }));

  res.json({ success: true, data: files });
}));

module.exports = router;
