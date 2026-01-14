const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { ROLES } = require('../utils/constants');
const orderController = require('../controllers/orderController');

router.post(
	'/',
	authMiddleware,
	roleMiddleware([ROLES.CUSTOMER]),
	orderController.createOrderValidators,
	orderController.placeOrder
);
router.get('/my', authMiddleware, orderController.myOrders);
router.get('/:id', authMiddleware, orderController.orderIdValidators, orderController.getOrder);
router.put('/:id/cancel', authMiddleware, orderController.cancelValidators, orderController.cancelOrder);

module.exports = router;
