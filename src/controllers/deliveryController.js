const { param } = require('express-validator');

const Order = require('../models/Order');
const User = require('../models/User');

const { AppError } = require('../utils/AppError');
const { ORDER_STATUS, PAYMENT_METHOD } = require('../utils/constants');
const { validateMiddleware } = require('../middlewares/validateMiddleware');
const { notifyUser } = require('../services/notificationService');

async function assignedOrders(req, res, next) {
  try {
    const orders = await Order.find({
      deliveryBoyUserId: req.user.id,
      status: { $in: [ORDER_STATUS.READY, ORDER_STATUS.OUT_FOR_DELIVERY] },
    }).sort({ updatedAt: -1 });

    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

const orderIdValidators = [param('id').isMongoId().withMessage('invalid id'), validateMiddleware];

async function pickupOrder(req, res, next) {
  try {
    const io = req.app.get('io');

    const order = await Order.findOne({ _id: req.params.id, deliveryBoyUserId: req.user.id });
    if (!order) throw new AppError('Order not found', 404, 'NOT_FOUND');
    if (order.status !== ORDER_STATUS.READY) throw new AppError('Invalid status transition', 400, 'INVALID_TRANSITION');

    order.status = ORDER_STATUS.OUT_FOR_DELIVERY;
    order.statusTimeline.outForDeliveryAt = new Date();
    await order.save();

    await notifyUser({
      io,
      userId: order.customerUserId,
      type: 'out_for_delivery',
      title: 'Out for Delivery',
      message: 'Your order is out for delivery',
      data: { orderId: String(order._id) },
      channel: 'SOCKET',
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function deliverOrder(req, res, next) {
  try {
    const io = req.app.get('io');

    const order = await Order.findOne({ _id: req.params.id, deliveryBoyUserId: req.user.id });
    if (!order) throw new AppError('Order not found', 404, 'NOT_FOUND');
    if (order.status !== ORDER_STATUS.OUT_FOR_DELIVERY) throw new AppError('Invalid status transition', 400, 'INVALID_TRANSITION');

    order.status = ORDER_STATUS.DELIVERED;
    order.statusTimeline.deliveredAt = new Date();

    // COD settlement
    if (order.paymentMethod === PAYMENT_METHOD.COD) {
      order.isPaid = true;
      await User.updateOne(
        { _id: req.user.id },
        {
          $inc: {
            'deliveryProfile.totalCashCollected': order.total,
          },
        }
      );
    }

    await order.save();

    await notifyUser({
      io,
      userId: order.customerUserId,
      type: 'delivered',
      title: 'Delivered',
      message: 'Order delivered successfully',
      data: { orderId: String(order._id) },
      channel: 'SOCKET',
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

module.exports = { assignedOrders, pickupOrder, deliverOrder, orderIdValidators };
