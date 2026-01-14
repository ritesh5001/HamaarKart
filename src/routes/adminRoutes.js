const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { ROLES } = require('../utils/constants');
const adminController = require('../controllers/adminController');

router.get('/dashboard', authMiddleware, roleMiddleware([ROLES.ADMIN]), adminController.dashboard);
router.get('/users', authMiddleware, roleMiddleware([ROLES.ADMIN]), adminController.listUsers);
router.get('/shops', authMiddleware, roleMiddleware([ROLES.ADMIN]), adminController.listShops);
router.get('/delivery-boys', authMiddleware, roleMiddleware([ROLES.ADMIN]), adminController.listDeliveryBoys);

router.put(
	'/shops/:id/approve',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	adminController.shopApproveValidators,
	adminController.approveShop
);
router.put(
	'/users/:id/block',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	adminController.blockUserValidators,
	adminController.blockUser
);

router.get(
	'/reports/sales',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	adminController.reportValidators,
	adminController.salesReport
);
router.get(
	'/reports/orders',
	authMiddleware,
	roleMiddleware([ROLES.ADMIN]),
	adminController.reportValidators,
	adminController.ordersReport
);

module.exports = router;
