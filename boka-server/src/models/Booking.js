const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['merchant', 'friend'], required: true },
  title: { type: String, default: '' },

  // 商家预约字段
  merchantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Merchant' },
  merchantName: { type: String, default: '' },
  serviceName: { type: String, default: '' },
  staffName: { type: String, default: '' },

  // 好友预约字段
  activityType: { type: String, default: '' },
  activityIcon: { type: String, default: '' },
  locationName: { type: String, default: '' },
  locationAddress: { type: String, default: '' },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    avatar: String,
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
  }],

  date: { type: String, required: true },
  time: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled'],
    default: 'pending'
  },
  statusText: { type: String, default: '待确认' },
  remark: { type: String, default: '' },
  costMode: { type: String, default: 'aa' },
  reminder: { type: String, default: '' }
}, { timestamps: true });

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ merchantId: 1, status: 1 });
bookingSchema.index({ merchantId: 1, date: 1 });

module.exports = mongoose.model('Booking', bookingSchema);