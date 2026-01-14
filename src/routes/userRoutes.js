const router = require('express').Router();

const { authMiddleware } = require('../middlewares/authMiddleware');
const userController = require('../controllers/userController');

router.get('/me', authMiddleware, userController.myProfile);

module.exports = router;
