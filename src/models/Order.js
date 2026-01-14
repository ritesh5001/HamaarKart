const mongoose = require('mongoose');

const { ORDER_STATUS, PAYMENT_METHOD } = require('../utils/constants');

const OrderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    deliveryBoyUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PLACED, index: true },

    items: { type: [OrderItemSchema], required: true },

    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },

    paymentMethod: { type: String, enum: Object.values(PAYMENT_METHOD), required: true, index: true },
    isPaid: { type: Boolean, default: false, index: true },

    deliveryAddress: {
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

    statusTimeline: {
      placedAt: { type: Date, default: Date.now },
      acceptedAt: { type: Date },
      readyAt: { type: Date },
      outForDeliveryAt: { type: Date },
      deliveredAt: { type: Date },
      cancelledAt: { type: Date },
    },

    cancelReason: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

OrderSchema.index({ 'deliveryAddress.geo': '2dsphere' });

module.exports = mongoose.model('Order', OrderSchema);
