const mongoose = require('mongoose');

const merchantSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  typeId: { type: mongoose.Schema.Types.ObjectId, ref: 'MerchantType' },
  typeName: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  latitude: { type: Number },
  longitude: { type: Number },
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '22:00' },
  logo: { type: String, default: '' },
  images: [{ type: String }],
  description: { type: String, default: '' },
  serviceTags: [{ type: String }],
  status: {
    type: String,
    enum: ['draft', 'pending', 'active', 'rejected', 'closed'],
    default: 'draft'
  },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  timeSlots: [{ type: String }],
  timeSlotConfig: {
    maxPerSlot: { type: Number, default: 5 }
  }
}, { timestamps: true });

merchantSchema.index({ status: 1, rating: -1 });
merchantSchema.index({ typeId: 1, status: 1 });
merchantSchema.index({ name: 'text', address: 'text', serviceTags: 'text' });

module.exports = mongoose.model('Merchant', merchantSchema);
