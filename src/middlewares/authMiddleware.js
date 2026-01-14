const User = require('../models/User');
const { AppError } = require('../utils/AppError');
const { verifyAccessToken } = require('../services/tokenService');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive || user.isBlocked) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
    }

    req.user = {
      id: String(user._id),
      role: user.role,
      shopId: user.shopId ? String(user.shopId) : null,
    };

    return next();
  } catch (err) {
    // Normalize JWT errors into consistent 401 responses
    if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError' || err?.name === 'NotBeforeError') {
      return next(new AppError('Unauthorized', 401, 'UNAUTHORIZED'));
    }
    return next(err);
  }
}

module.exports = { authMiddleware };
