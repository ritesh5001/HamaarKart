const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema(
  {
    ownerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },

    name: { type: String, required: true, trim: true, index: true },
    phone: { type: String, trim: true },

    address: {
      line1: { type: String, trim: true },
      line2: { type: String, trim: true },
      landmark: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true, index: true },
      geo: {
        type: { type: String, enum: ['Point'] },
        coordinates: { type: [Number], default: undefined },
      },
    },

    isApproved: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },

    openingHours: {
      open: { type: String, trim: true },
      close: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

ShopSchema.index({ 'address.geo': '2dsphere' });

module.exports = mongoose.model('Shop', ShopSchema);
