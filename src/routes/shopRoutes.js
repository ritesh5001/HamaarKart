const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { ROLES } = require('../utils/constants');
const shopController = require('../controllers/shopController');

router.post(
	'/register',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.registerShopValidators,
	shopController.registerShop
);
router.get('/me', authMiddleware, roleMiddleware([ROLES.SHOP_OWNER]), shopController.getMyShop);
router.put(
	'/me',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.updateShopValidators,
	shopController.updateMyShop
);

router.get('/orders', authMiddleware, roleMiddleware([ROLES.SHOP_OWNER]), shopController.listShopOrders);
router.put(
	'/orders/:id/accept',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.orderIdValidators,
	shopController.acceptOrder
);
router.put(
	'/orders/:id/ready',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.orderIdValidators,
	shopController.readyOrder
);

router.post(
	'/products',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.productCreateValidators,
	shopController.createProduct
);
router.put(
	'/products/:id',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.productUpdateValidators,
	shopController.updateProduct
);
router.delete(
	'/products/:id',
	authMiddleware,
	roleMiddleware([ROLES.SHOP_OWNER]),
	shopController.productUpdateValidators,
	shopController.deleteProduct
);

module.exports = router;
