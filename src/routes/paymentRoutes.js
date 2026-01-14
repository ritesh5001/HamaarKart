const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const paymentController = require('../controllers/paymentController');

router.post('/create-order', authMiddleware, paymentController.createPaymentOrderValidators, paymentController.createPaymentOrder);
router.post('/verify', authMiddleware, paymentController.verifyValidators, paymentController.verifyPayment);
router.post('/webhook', paymentController.webhook);

module.exports = router;
