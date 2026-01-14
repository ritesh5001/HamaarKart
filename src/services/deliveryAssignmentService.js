const User = require('../models/User');
const { ROLES } = require('../utils/constants');

async function findAvailableDeliveryBoy() {
  return User.findOne({
    role: ROLES.DELIVERY_BOY,
    isActive: true,
    isBlocked: false,
    'deliveryProfile.isAvailable': true,
  }).sort({ updatedAt: -1 });
}

module.exports = { findAvailableDeliveryBoy };
