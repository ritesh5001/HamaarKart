const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { AppError } = require('../utils/AppError');

function signAccessToken(user) {
  const payload = {
    sub: String(user._id),
    role: user.role,
    shopId: user.shopId ? String(user.shopId) : undefined,
  };

  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
}

function signRefreshToken(user) {
  const payload = { sub: String(user._id), t: 'refresh' };
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  if (payload.t !== 'refresh') {
    throw new AppError('Invalid refresh token', 401, 'INVALID_TOKEN');
  }
  return payload;
}

async function hashToken(token) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(token, salt);
}

async function compareToken(token, tokenHash) {
  if (!tokenHash) return false;
  return bcrypt.compare(token, tokenHash);
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  compareToken,
};
