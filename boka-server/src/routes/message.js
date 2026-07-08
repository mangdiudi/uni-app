const express = require('express');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Message = require('../models/Message');

const router = express.Router();

router.use(auth);

/**
 * GET /api/message/unread-count
 * 获取未读消息数量
 */
router.get('/unread-count', asyncHandler(async (req, res) => {
  const count = await Message.countDocuments({
    userId: req.userId,
    isRead: false
  });
  res.json({ success: true, data: { count } });
}));

/**
 * GET /api/message/list
 * 获取消息列表
 */
router.get('/list', asyncHandler(async (req, res) => {
  const { type, page = 1, pageSize = 20 } = req.query;
  const query = { userId: req.userId };
  if (type && type !== 'all') query.type = type;

  const pageNum = Math.max(1, parseInt(page));
  const size = Math.min(50, Math.max(1, parseInt(pageSize)));

  const [data, total] = await Promise.all([
    Message.find(query)
      .skip((pageNum - 1) * size)
      .limit(size)
      .sort({ createdAt: -1 }),
    Message.countDocuments(query)
  ]);

  res.json({ success: true, data, total });
}));

/**
 * PUT /api/message/read
 * 标记消息已读
 * body: { messageId?: string }  不传或传 'all' 则全部已读
 */
router.put('/read', asyncHandler(async (req, res) => {
  const { messageId } = req.body;

  if (messageId && messageId !== 'all') {
    await Message.findOneAndUpdate(
      { _id: messageId, userId: req.userId },
      { $set: { isRead: true } }
    );
  } else {
    await Message.updateMany(
      { userId: req.userId, isRead: false },
      { $set: { isRead: true } }
    );
  }

  res.json({ success: true });
}));

/**
 * DELETE /api/message/:id
 * 删除单条消息
 */
router.delete('/:id', asyncHandler(async (req, res) => {
  const result = await Message.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId
  });

  if (!result) {
    return res.status(404).json({ success: false, errMsg: '消息不存在' });
  }

  res.json({ success: true, message: '已删除' });
}));

module.exports = router;
