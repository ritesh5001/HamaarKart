const { body } = require('express-validator');

const { validateMiddleware } = require('../middlewares/validateMiddleware');
const { AppError } = require('../utils/AppError');
const { createRazorpayOrder, confirmRazorpayPayment, verifyWebhookSignature } = require('../services/paymentService');

const createPaymentOrderValidators = [body('orderId').isMongoId().withMessage('orderId required'), validateMiddleware];

async function createPaymentOrder(req, res, next) {
  try {
    const { orderId } = req.body;
    const out = await createRazorpayOrder({ orderId });

    res.json({
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        order: out.rzpOrder,
      },
      payment: out.payment,
    });
  } catch (err) {
    next(err);
  }
}

const verifyValidators = [
  body('orderId').isMongoId(),
  body('razorpayOrderId').isString().notEmpty(),
  body('razorpayPaymentId').isString().notEmpty(),
  body('razorpaySignature').isString().notEmpty(),
  validateMiddleware,
];

async function verifyPayment(req, res, next) {
  try {
    const payment = await confirmRazorpayPayment({
      orderId: req.body.orderId,
      razorpayOrderId: req.body.razorpayOrderId,
      razorpayPaymentId: req.body.razorpayPaymentId,
      razorpaySignature: req.body.razorpaySignature,
    });

    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

// Webhook structure (raw body verification). For now, accept JSON and verify using a pre-serialized string.
async function webhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = JSON.stringify(req.body);

    const ok = verifyWebhookSignature({ rawBody, signature });
    if (!ok) throw new AppError('Invalid webhook signature', 400, 'INVALID_WEBHOOK_SIGNATURE');

    // TODO: Map event -> update Payment/Order. Kept ready as structure.
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  webhook,
  createPaymentOrderValidators,
  verifyValidators,
};
