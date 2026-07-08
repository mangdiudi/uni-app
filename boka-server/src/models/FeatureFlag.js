const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema({
  merchantEnabled: { type: Boolean, default: true },
  // 后续可扩展更多开关
}, { timestamps: true });

// 只保留一条配置记录
featureFlagSchema.statics.getFlags = async function () {
  let flags = await this.findOne();
  if (!flags) {
    flags = await this.create({ merchantEnabled: true });
  }
  return flags;
};

module.exports = mongoose.model('FeatureFlag', featureFlagSchema);
