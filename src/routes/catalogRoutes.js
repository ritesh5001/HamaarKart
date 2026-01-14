const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { ROLES } = require('../utils/constants');
const catalogController = require('../controllers/catalogController');

router.get('/categories', catalogController.listCategories);
router.post(
	'/categories',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	catalogController.categoryUpsertValidators,
	catalogController.createCategory
);
router.put(
	'/categories/:id',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	catalogController.categoryIdValidators,
	catalogController.categoryUpsertValidators,
	catalogController.updateCategory
);
router.delete(
	'/categories/:id',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	catalogController.categoryIdValidators,
	catalogController.deleteCategory
);

router.get('/products/search', catalogController.productSearchValidators, catalogController.searchProducts);

module.exports = router;
