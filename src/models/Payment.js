const mongoose = require('mongoose');

const { PAYMENT_METHOD, PAYMENT_STATUS } = require('../utils/constants');

const PaymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true, index: true },

    method: { type: String, enum: Object.values(PAYMENT_METHOD), required: true, index: true },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.CREATED, index: true },

    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },

    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String, index: true },
    razorpaySignature: { type: String },

    webhookEvent: { type: String },
    meta: { type: Object },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', PaymentSchema);
