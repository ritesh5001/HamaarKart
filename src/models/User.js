const mongoose = require('mongoose');

const { ROLES } = require('../utils/constants');

const AddressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    landmark: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true, index: true },
    geo: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, trim: true, unique: true, index: true },
    name: { type: String, trim: true },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER, index: true },

    isActive: { type: Boolean, default: true, index: true },
    isBlocked: { type: Boolean, default: false, index: true },

    address: { type: AddressSchema },

    // Delivery boy fields
    deliveryProfile: {
      isAvailable: { type: Boolean, default: false, index: true },
      vehicleType: { type: String, trim: true },
      totalCashCollected: { type: Number, default: 0 },
    },

    // OTP
    otpHash: { type: String },
    otpExpiresAt: { type: Date, index: true },
    otpLastSentAt: { type: Date },

    // Refresh token (single-session simplification; can be extended to multi-session)
    refreshTokenHash: { type: String },
    refreshTokenExpiresAt: { type: Date },

    // Shop link (for shop owners)
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', index: true },
  },
  { timestamps: true }
);

UserSchema.index({ 'address.geo': '2dsphere' });

module.exports = mongoose.model('User', UserSchema);
