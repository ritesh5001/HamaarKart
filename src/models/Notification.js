const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, trim: true, index: true },
    title: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    data: { type: Object },

    channel: { type: String, enum: ['SOCKET', 'PUSH', 'SYSTEM'], default: 'SYSTEM', index: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', NotificationSchema);
