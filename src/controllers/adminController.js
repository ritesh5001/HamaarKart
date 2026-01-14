const { param, query } = require('express-validator');

const User = require('../models/User');
const Shop = require('../models/Shop');
const Order = require('../models/Order');

const { validateMiddleware } = require('../middlewares/validateMiddleware');
const { AppError } = require('../utils/AppError');
const { ROLES, ORDER_STATUS } = require('../utils/constants');

async function dashboard(req, res, next) {
  try {
    const [users, shops, orders] = await Promise.all([
      User.countDocuments({}),
      Shop.countDocuments({}),
      Order.countDocuments({}),
    ]);

    res.json({ stats: { users, shops, orders } });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const users = await User.find({ role: { $ne: ROLES.ADMIN } })
      .select('-otpHash -refreshTokenHash')
      .sort({ createdAt: -1 })
      .limit(Number(req.query.limit || 100));
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

async function listShops(req, res, next) {
  try {
    const shops = await Shop.find({}).sort({ createdAt: -1 }).limit(Number(req.query.limit || 100));
    res.json({ shops });
  } catch (err) {
    next(err);
  }
}

async function listDeliveryBoys(req, res, next) {
  try {
    const users = await User.find({ role: ROLES.DELIVERY_BOY })
      .select('-otpHash -refreshTokenHash')
      .sort({ createdAt: -1 })
      .limit(Number(req.query.limit || 100));
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

const shopApproveValidators = [param('id').isMongoId(), validateMiddleware];

async function approveShop(req, res, next) {
  try {
    const shop = await Shop.findByIdAndUpdate(req.params.id, { $set: { isApproved: true } }, { new: true });
    if (!shop) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ shop });
  } catch (err) {
    next(err);
  }
}

const blockUserValidators = [param('id').isMongoId(), validateMiddleware];

async function blockUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { isBlocked: true } }, { new: true }).select(
      '-otpHash -refreshTokenHash'
    );
    if (!user) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

const reportValidators = [
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  validateMiddleware,
];

async function salesReport(req, res, next) {
  try {
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const rows = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: from, $lte: to },
          status: ORDER_STATUS.DELIVERED,
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$total' },
          deliveredOrders: { $sum: 1 },
        },
      },
    ]);

    res.json({ from, to, report: rows[0] || { totalSales: 0, deliveredOrders: 0 } });
  } catch (err) {
    next(err);
  }
}

async function ordersReport(req, res, next) {
  try {
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const rows = await Order.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({ from, to, byStatus: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  dashboard,
  listUsers,
  listShops,
  listDeliveryBoys,
  approveShop,
  blockUser,
  salesReport,
  ordersReport,
  shopApproveValidators,
  blockUserValidators,
  reportValidators,
};
