const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  openid: { type: String, required: true, unique: true, index: true },
  nickName: { type: String, default: '微信用户' },
  avatarUrl: { type: String, default: '' },
  phone: { type: String, default: '' },
  gender: { type: Number, default: 0 }, // 0-未知, 1-男, 2-女
  role: { type: String, enum: ['user', 'merchant', 'admin'], default: 'user' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
