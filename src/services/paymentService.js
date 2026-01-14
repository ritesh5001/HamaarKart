const crypto = require('crypto');
const Razorpay = require('razorpay');

const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { AppError } = require('../utils/AppError');
const { PAYMENT_METHOD, PAYMENT_STATUS } = require('../utils/constants');

function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new AppError('Razorpay not configured', 500, 'PAYMENT_CONFIG_ERROR');
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function createRazorpayOrder({ orderId }) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found', 404, 'NOT_FOUND');

  const amountPaise = Math.round(order.total * 100);

  const rzp = getRazorpayClient();
  const rzpOrder = await rzp.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `order_${order._id}`,
    notes: { orderId: String(order._id) },
  });

  const payment = await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: {
        method: PAYMENT_METHOD.RAZORPAY,
        status: PAYMENT_STATUS.CREATED,
        amount: order.total,
        currency: 'INR',
        razorpayOrderId: rzpOrder.id,
      },
    },
    { upsert: true, new: true }
  );

  return { rzpOrder, payment };
}

function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  return expected === razorpaySignature;
}

async function confirmRazorpayPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const ok = verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature });
  if (!ok) throw new AppError('Invalid payment signature', 400, 'INVALID_PAYMENT_SIGNATURE');

  const payment = await Payment.findOne({ orderId });
  if (!payment) throw new AppError('Payment not found', 404, 'NOT_FOUND');

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = PAYMENT_STATUS.CAPTURED;
  await payment.save();

  await Order.updateOne({ _id: orderId }, { $set: { isPaid: true } });

  return payment;
}

function verifyWebhookSignature({ rawBody, signature }) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return expected === signature;
}

module.exports = {
  createRazorpayOrder,
  confirmRazorpayPayment,
  verifyWebhookSignature,
};
