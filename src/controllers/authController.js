const { body } = require('express-validator');

const User = require('../models/User');
const Shop = require('../models/Shop');
const { AppError } = require('../utils/AppError');
const { ROLES } = require('../utils/constants');
const { generateOtp, hashOtp, verifyOtp } = require('../services/otpService');
const {
  signAccessToken,
  signRefreshToken,
  hashToken,
  compareToken,
  verifyRefreshToken,
} = require('../services/tokenService');

const { validateMiddleware } = require('../middlewares/validateMiddleware');

const sendOtpValidators = [
  body('phone').isString().trim().notEmpty().withMessage('phone is required'),
  body('role').optional().isIn(Object.values(ROLES)).withMessage('invalid role'),
  validateMiddleware,
];

async function sendOtp(req, res, next) {
  try {
    const { phone, role } = req.body;

    const otp = generateOtp();
    const otpHash = await hashOtp(otp);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + Number(process.env.OTP_TTL_MS || 5 * 60 * 1000));

    const user = await User.findOneAndUpdate(
      { phone },
      {
        $setOnInsert: {
          phone,
          role: role || ROLES.CUSTOMER,
          isActive: true,
          isBlocked: false,
        },
        $set: {
          otpHash,
          otpExpiresAt: expiresAt,
          otpLastSentAt: now,
        },
      },
      { upsert: true, new: true }
    );

    // NOTE: In production, integrate SMS provider here.
    // For dev, we return OTP only if explicitly allowed.
    const devOtp = process.env.RETURN_OTP_IN_RESPONSE === 'true' ? otp : undefined;

    res.json({
      message: 'OTP sent',
      userId: String(user._id),
      otp: devOtp,
    });
  } catch (err) {
    next(err);
  }
}

const verifyOtpValidators = [
  body('phone').isString().trim().notEmpty().withMessage('phone is required'),
  body('otp').isString().trim().isLength({ min: 4 }).withMessage('otp is required'),
  body('refreshToken').optional().isString(),
  validateMiddleware,
];

async function verifyOtpAndLogin(req, res, next) {
  try {
    const { phone, otp } = req.body;

    const user = await User.findOne({ phone });
    if (!user || !user.otpHash || !user.otpExpiresAt) {
      throw new AppError('OTP not requested', 400, 'OTP_NOT_REQUESTED');
    }

    if (user.otpExpiresAt.getTime() < Date.now()) {
      throw new AppError('OTP expired', 400, 'OTP_EXPIRED');
    }

    const ok = await verifyOtp(otp, user.otpHash);
    if (!ok) {
      throw new AppError('Invalid OTP', 400, 'INVALID_OTP');
    }

    // Clear OTP after successful verification
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;

    // Ensure SHOP_OWNER has shopId if already created
    if (user.role === ROLES.SHOP_OWNER && !user.shopId) {
      const shop = await Shop.findOne({ ownerUserId: user._id });
      if (shop) user.shopId = shop._id;
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    user.refreshTokenHash = await hashToken(refreshToken);
    user.refreshTokenExpiresAt = new Date(
      Date.now() + Number(process.env.REFRESH_TOKEN_TTL_MS || 30 * 24 * 60 * 60 * 1000)
    );

    await user.save();

    res.json({
      message: 'Logged in',
      user: {
        id: String(user._id),
        phone: user.phone,
        name: user.name,
        role: user.role,
        shopId: user.shopId ? String(user.shopId) : null,
      },
      tokens: { accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-otpHash -refreshTokenHash');
    if (!user) throw new AppError('Not found', 404, 'NOT_FOUND');
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

const logoutValidators = [
  body('refreshToken').isString().notEmpty().withMessage('refreshToken is required'),
  validateMiddleware,
];

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;

    const payload = verifyRefreshToken(refreshToken);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.json({ message: 'Logged out' });
    }

    const ok = await compareToken(refreshToken, user.refreshTokenHash);
    if (!ok) {
      return res.json({ message: 'Logged out' });
    }

    user.refreshTokenHash = undefined;
    user.refreshTokenExpiresAt = undefined;
    await user.save();

    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  sendOtp,
  verifyOtpAndLogin,
  me,
  logout,
  sendOtpValidators,
  verifyOtpValidators,
  logoutValidators,
};
