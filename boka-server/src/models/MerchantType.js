const mongoose = require('mongoose');

const merchantTypeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  icon: { type: String, default: '' },
  iconPath: { type: String, default: '' },
  color: { type: String, default: '#666666' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  sort: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('MerchantType', merchantTypeSchema);
