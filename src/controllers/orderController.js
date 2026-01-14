const { body, param } = require('express-validator');

const Order = require('../models/Order');
const { AppError } = require('../utils/AppError');
const { ORDER_STATUS, ROLES } = require('../utils/constants');
const { validateMiddleware } = require('../middlewares/validateMiddleware');
const { createOrder, canViewOrder } = require('../services/orderService');

const createOrderValidators = [
  body('shopId').isMongoId().withMessage('shopId is required'),
  body('items').isArray({ min: 1 }).withMessage('items is required'),
  body('items.*.productId').isMongoId().withMessage('productId required'),
  body('items.*.qty').isInt({ min: 1 }).withMessage('qty required'),
  body('paymentMethod').isString().trim().notEmpty(),
  body('deliveryAddress').optional().isObject(),
  body('notes').optional().isString(),
  validateMiddleware,
];

async function placeOrder(req, res, next) {
  try {
    const io = req.app.get('io');
    const order = await createOrder({
      io,
      customerUserId: req.user.id,
      shopId: req.body.shopId,
      items: req.body.items,
      paymentMethod: req.body.paymentMethod,
      deliveryAddress: req.body.deliveryAddress,
      notes: req.body.notes,
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
}

const orderIdValidators = [param('id').isMongoId().withMessage('invalid id'), validateMiddleware];

async function getOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Not found', 404, 'NOT_FOUND');

    const ok = canViewOrder({ role: req.user.role, userId: req.user.id, shopId: req.user.shopId, order });
    if (!ok) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function myOrders(req, res, next) {
  try {
    const limit = Number(req.query.limit || 50);

    if (req.user.role === ROLES.CUSTOMER) {
      const orders = await Order.find({ customerUserId: req.user.id }).sort({ createdAt: -1 }).limit(limit);
      return res.json({ orders });
    }

    if (req.user.role === ROLES.SHOP_OWNER) {
      const orders = await Order.find({ shopId: req.user.shopId }).sort({ createdAt: -1 }).limit(limit);
      return res.json({ orders });
    }

    if (req.user.role === ROLES.DELIVERY_BOY) {
      const orders = await Order.find({ deliveryBoyUserId: req.user.id }).sort({ createdAt: -1 }).limit(limit);
      return res.json({ orders });
    }

    const orders = await Order.find({}).sort({ createdAt: -1 }).limit(limit);
    return res.json({ orders });
  } catch (err) {
    next(err);
  }
}

const cancelValidators = [
  param('id').isMongoId(),
  body('reason').optional().isString().trim(),
  validateMiddleware,
];

async function cancelOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Not found', 404, 'NOT_FOUND');

    if (req.user.role !== ROLES.CUSTOMER || String(order.customerUserId) !== String(req.user.id)) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    if (order.status !== ORDER_STATUS.PLACED) {
      throw new AppError('Cannot cancel now', 400, 'INVALID_TRANSITION');
    }

    order.status = ORDER_STATUS.CANCELLED;
    order.statusTimeline.cancelledAt = new Date();
    order.cancelReason = req.body.reason;
    await order.save();

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  placeOrder,
  getOrder,
  myOrders,
  cancelOrder,
  createOrderValidators,
  orderIdValidators,
  cancelValidators,
};
