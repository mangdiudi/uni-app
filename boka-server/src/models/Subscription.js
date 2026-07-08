const mongoose = require('mongoose');

/**
 * 订阅消息记录模型
 * 跟踪每个用户对不同模板的可用订阅次数
 * 一次性订阅：用户每次授权 +1，后端发送消息时 -1
 */
const subscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  templateId: { type: String, required: true, index: true },
  availableCount: { type: Number, default: 0 },
  totalSubscribed: { type: Number, default: 0 },
  totalSent: { type: Number, default: 0 }
}, { timestamps: true });

subscriptionSchema.index({ userId: 1, templateId: 1 }, { unique: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
