const { body, param, query } = require('express-validator');

const Category = require('../models/Category');
const Product = require('../models/Product');
const { AppError } = require('../utils/AppError');
const { validateMiddleware } = require('../middlewares/validateMiddleware');

const categoryUpsertValidators = [
  body('name').isString().trim().notEmpty().withMessage('name is required'),
  body('description').optional().isString(),
  validateMiddleware,
];

async function listCategories(req, res, next) {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const category = await Category.create({ name: req.body.name, description: req.body.description });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
}

const categoryIdValidators = [param('id').isMongoId().withMessage('invalid id'), validateMiddleware];

async function updateCategory(req, res, next) {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: { name: req.body.name, description: req.body.description } },
      { new: true }
    );
    if (!category) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ category });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { new: true });
    if (!category) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

const productSearchValidators = [query('q').isString().trim().notEmpty().withMessage('q is required'), validateMiddleware];

async function searchProducts(req, res, next) {
  try {
    const q = req.query.q;
    const products = await Product.find({ $text: { $search: q }, isActive: true })
      .select('name description price mrp unit stockQty shopId categoryId')
      .limit(Number(req.query.limit || 20));
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  searchProducts,
  categoryUpsertValidators,
  categoryIdValidators,
  productSearchValidators,
};
