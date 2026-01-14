const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { ROLES } = require('../utils/constants');
const deliveryController = require('../controllers/deliveryController');

router.get(
	'/orders/assigned',
	authMiddleware,
	roleMiddleware([ROLES.DELIVERY_BOY]),
	deliveryController.assignedOrders
);
router.put(
	'/orders/:id/pickup',
	authMiddleware,
	roleMiddleware([ROLES.DELIVERY_BOY]),
	deliveryController.orderIdValidators,
	deliveryController.pickupOrder
);
router.put(
	'/orders/:id/delivered',
	authMiddleware,
	roleMiddleware([ROLES.DELIVERY_BOY]),
	deliveryController.orderIdValidators,
	deliveryController.deliverOrder
);

module.exports = router;
