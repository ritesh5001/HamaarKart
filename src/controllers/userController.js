const User = require('../models/User');
const { AppError } = require('../utils/AppError');

async function myProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-otpHash -refreshTokenHash');
    if (!user) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

module.exports = { myProfile };
