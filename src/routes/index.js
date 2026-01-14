const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/shops', require('./shopRoutes'));
router.use('/', require('./catalogRoutes')); // categories + product search
router.use('/orders', require('./orderRoutes'));
router.use('/delivery', require('./deliveryRoutes'));
router.use('/payments', require('./paymentRoutes'));
router.use('/admin', require('./adminRoutes'));

module.exports = router;
