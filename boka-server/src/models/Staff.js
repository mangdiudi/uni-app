const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true,
    index: true
  },
  name: { type: String, required: true },
  title: { type: String, default: '' },
  phone: { type: String, default: '' },
  image: { type: String, default: '' },
  description: { type: String, default: '' },
  tags: [{ type: String }],
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  rating: { type: Number, default: 5.0, min: 0, max: 5 },
  bookingCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Staff', staffSchema);
