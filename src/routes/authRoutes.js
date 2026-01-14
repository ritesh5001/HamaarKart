const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const authController = require('../controllers/authController');

router.post('/send-otp', authController.sendOtpValidators, authController.sendOtp);
router.post('/verify-otp', authController.verifyOtpValidators, authController.verifyOtpAndLogin);
router.get('/me', authMiddleware, authController.me);
router.post('/logout', authController.logoutValidators, authController.logout);

module.exports = router;
