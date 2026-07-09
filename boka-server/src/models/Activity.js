const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  activityType: { type: String, default: '' },

  date: { type: String, required: true },
  time: { type: String, required: true },

  locationName: { type: String, default: '' },
  locationAddress: { type: String, default: '' },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },

  maxParticipants: { type: Number, default: 10 },
  costMode: { type: String, default: 'aa' },
  remark: { type: String, default: '' },
  reminder: { type: String, default: '' },

  joiners: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    nickName: String,
    avatarUrl: String,
    joinedAt: { type: Date, default: Date.now }
  }],

  status: {
    type: String,
    enum: ['open', 'full', 'closed', 'cancelled'],
    default: 'open'
  },
  statusText: { type: String, default: '报名中' }
}, { timestamps: true });

activitySchema.index({ userId: 1, createdAt: -1 });
activitySchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
