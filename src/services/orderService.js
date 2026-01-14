const mongoose = require('mongoose');

const Order = require('../models/Order');
const Product = require('../models/Product');
const Shop = require('../models/Shop');
const User = require('../models/User');

const { AppError } = require('../utils/AppError');
const { ORDER_STATUS, ROLES, PAYMENT_METHOD } = require('../utils/constants');
const { findAvailableDeliveryBoy } = require('./deliveryAssignmentService');
const { notifyUser, notifyShop } = require('./notificationService');

async function createOrder({ io, customerUserId, shopId, items, paymentMethod, deliveryAddress, notes }) {
  if (!items?.length) {
    throw new AppError('Items required', 400, 'VALIDATION_ERROR');
  }

  const shop = await Shop.findById(shopId);
  if (!shop || !shop.isActive || !shop.isApproved) {
    throw new AppError('Shop not available', 400, 'SHOP_UNAVAILABLE');
  }

  // Transaction keeps stock + order consistent.
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds }, shopId, isActive: true }).session(session);

    if (products.length !== productIds.length) {
      throw new AppError('One or more products invalid', 400, 'INVALID_PRODUCTS');
    }

    const productById = new Map(products.map((p) => [String(p._id), p]));

    const normalizedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = productById.get(String(item.productId));
      const qty = Number(item.qty);
      if (!Number.isFinite(qty) || qty < 1) {
        throw new AppError('Invalid qty', 400, 'VALIDATION_ERROR');
      }
      if (product.stockQty < qty) {
        throw new AppError(`Insufficient stock for ${product.name}`, 400, 'OUT_OF_STOCK');
      }

      const price = product.price;
      const lineTotal = price * qty;
      subtotal += lineTotal;

      normalizedItems.push({
        productId: product._id,
        name: product.name,
        qty,
        price,
        lineTotal,
      });

      await Product.updateOne({ _id: product._id }, { $inc: { stockQty: -qty } }).session(session);
    }

    const deliveryFee = Number(process.env.DEFAULT_DELIVERY_FEE || 0);
    const total = subtotal + deliveryFee;

    if (!Object.values(PAYMENT_METHOD).includes(paymentMethod)) {
      throw new AppError('Invalid payment method', 400, 'VALIDATION_ERROR');
    }

    const order = await Order.create(
      [
        {
          customerUserId,
          shopId,
          items: normalizedItems,
          subtotal,
          deliveryFee,
          total,
          paymentMethod,
          deliveryAddress,
          notes,
          status: ORDER_STATUS.PLACED,
          statusTimeline: { placedAt: new Date() },
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    const created = order[0];

    // Notify shop owner + shop room
    const owner = await User.findById(shop.ownerUserId);
    if (owner) {
      await notifyUser({
        io,
        userId: owner._id,
        type: 'order_placed',
        title: 'New Order',
        message: `New order placed (#${created._id})`,
        data: { orderId: String(created._id) },
        channel: 'SOCKET',
      });
    }

    await notifyShop({ io, shopId: shop._id, type: 'order_placed', message: 'New order placed', data: { orderId: String(created._id) } });

    return created;
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    throw err;
  }
}

function canViewOrder({ role, userId, shopId, order }) {
  if (role === ROLES.ADMIN) return true;
  if (role === ROLES.CUSTOMER) return String(order.customerUserId) === String(userId);
  if (role === ROLES.SHOP_OWNER) return String(order.shopId) === String(shopId);
  if (role === ROLES.DELIVERY_BOY) return order.deliveryBoyUserId && String(order.deliveryBoyUserId) === String(userId);
  return false;
}

async function transitionShopAccept({ io, shopId, orderId }) {
  const order = await Order.findOne({ _id: orderId, shopId });
  if (!order) throw new AppError('Order not found', 404, 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.PLACED) {
    throw new AppError('Invalid status transition', 400, 'INVALID_TRANSITION');
  }

  order.status = ORDER_STATUS.ACCEPTED;
  order.statusTimeline.acceptedAt = new Date();
  await order.save();

  await notifyUser({
    io,
    userId: order.customerUserId,
    type: 'order_accepted',
    title: 'Order Accepted',
    message: 'Shop accepted your order',
    data: { orderId: String(order._id) },
    channel: 'SOCKET',
  });

  return order;
}

async function transitionShopReady({ io, shopId, orderId }) {
  const order = await Order.findOne({ _id: orderId, shopId });
  if (!order) throw new AppError('Order not found', 404, 'NOT_FOUND');
  if (![ORDER_STATUS.ACCEPTED].includes(order.status)) {
    throw new AppError('Invalid status transition', 400, 'INVALID_TRANSITION');
  }

  order.status = ORDER_STATUS.READY;
  order.statusTimeline.readyAt = new Date();

  // Assignment (simple): first available delivery boy.
  if (!order.deliveryBoyUserId) {
    const deliveryBoy = await findAvailableDeliveryBoy();
    if (deliveryBoy) {
      order.deliveryBoyUserId = deliveryBoy._id;
    }
  }

  await order.save();

  await notifyUser({
    io,
    userId: order.customerUserId,
    type: 'order_ready',
    title: 'Order Ready',
    message: 'Order is ready for delivery',
    data: { orderId: String(order._id) },
    channel: 'SOCKET',
  });

  if (order.deliveryBoyUserId) {
    await notifyUser({
      io,
      userId: order.deliveryBoyUserId,
      type: 'order_assigned',
      title: 'New Delivery Assigned',
      message: 'A new order has been assigned to you',
      data: { orderId: String(order._id) },
      channel: 'SOCKET',
    });
  }

  return order;
}

module.exports = {
  createOrder,
  canViewOrder,
  transitionShopAccept,
  transitionShopReady,
};
