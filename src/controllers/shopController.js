const { body, param } = require('express-validator');

const Shop = require('../models/Shop');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');

const { AppError } = require('../utils/AppError');
const { validateMiddleware } = require('../middlewares/validateMiddleware');
const { transitionShopAccept, transitionShopReady } = require('../services/orderService');

const registerShopValidators = [
  body('name').isString().trim().notEmpty().withMessage('name is required'),
  body('phone').optional().isString().trim(),
  body('address').optional().isObject(),
  validateMiddleware,
];

async function registerShop(req, res, next) {
  try {
    const ownerUserId = req.user.id;

    const existing = await Shop.findOne({ ownerUserId });
    if (existing) throw new AppError('Shop already registered', 400, 'SHOP_EXISTS');

    const shop = await Shop.create({
      ownerUserId,
      name: req.body.name,
      phone: req.body.phone,
      address: req.body.address,
      isApproved: false,
    });

    await User.updateOne({ _id: ownerUserId }, { $set: { shopId: shop._id } });

    res.status(201).json({ shop });
  } catch (err) {
    next(err);
  }
}

async function getMyShop(req, res, next) {
  try {
    const shop = await Shop.findOne({ ownerUserId: req.user.id });
    if (!shop) throw new AppError('Shop not found', 404, 'NOT_FOUND');
    res.json({ shop });
  } catch (err) {
    next(err);
  }
}

const updateShopValidators = [
  body('name').optional().isString().trim(),
  body('phone').optional().isString().trim(),
  body('address').optional().isObject(),
  body('openingHours').optional().isObject(),
  validateMiddleware,
];

async function updateMyShop(req, res, next) {
  try {
    const shop = await Shop.findOneAndUpdate(
      { ownerUserId: req.user.id },
      { $set: { name: req.body.name, phone: req.body.phone, address: req.body.address, openingHours: req.body.openingHours } },
      { new: true }
    );
    if (!shop) throw new AppError('Shop not found', 404, 'NOT_FOUND');
    res.json({ shop });
  } catch (err) {
    next(err);
  }
}

async function listShopOrders(req, res, next) {
  try {
    const shop = await Shop.findOne({ ownerUserId: req.user.id });
    if (!shop) throw new AppError('Shop not found', 404, 'NOT_FOUND');

    const orders = await Order.find({ shopId: shop._id }).sort({ createdAt: -1 }).limit(Number(req.query.limit || 50));
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

const orderIdValidators = [param('id').isMongoId().withMessage('invalid id'), validateMiddleware];

async function acceptOrder(req, res, next) {
  try {
    const io = req.app.get('io');
    const order = await transitionShopAccept({ io, shopId: req.user.shopId, orderId: req.params.id });
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function readyOrder(req, res, next) {
  try {
    const io = req.app.get('io');
    const order = await transitionShopReady({ io, shopId: req.user.shopId, orderId: req.params.id });
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

const productCreateValidators = [
  body('name').isString().trim().notEmpty(),
  body('description').optional().isString(),
  body('price').isNumeric(),
  body('mrp').optional().isNumeric(),
  body('unit').optional().isString(),
  body('stockQty').optional().isNumeric(),
  body('categoryId').optional().isMongoId(),
  validateMiddleware,
];

async function createProduct(req, res, next) {
  try {
    const product = await Product.create({
      shopId: req.user.shopId,
      categoryId: req.body.categoryId,
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      mrp: req.body.mrp != null ? Number(req.body.mrp) : undefined,
      unit: req.body.unit,
      stockQty: req.body.stockQty != null ? Number(req.body.stockQty) : 0,
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

const productUpdateValidators = [
  param('id').isMongoId(),
  body('name').optional().isString().trim(),
  body('description').optional().isString(),
  body('price').optional().isNumeric(),
  body('mrp').optional().isNumeric(),
  body('unit').optional().isString(),
  body('stockQty').optional().isNumeric(),
  body('categoryId').optional().isMongoId(),
  body('isActive').optional().isBoolean(),
  validateMiddleware,
];

async function updateProduct(req, res, next) {
  try {
    const update = { ...req.body };
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shopId: req.user.shopId },
      { $set: update },
      { new: true }
    );
    if (!product) throw new AppError('Product not found', 404, 'NOT_FOUND');
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shopId: req.user.shopId },
      { $set: { isActive: false } },
      { new: true }
    );
    if (!product) throw new AppError('Product not found', 404, 'NOT_FOUND');
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  registerShop,
  getMyShop,
  updateMyShop,
  listShopOrders,
  acceptOrder,
  readyOrder,
  createProduct,
  updateProduct,
  deleteProduct,
  registerShopValidators,
  updateShopValidators,
  orderIdValidators,
  productCreateValidators,
  productUpdateValidators,
};
