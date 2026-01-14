const bcrypt = require('bcryptjs');

function generateOtp() {
  // 6-digit numeric OTP
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function hashOtp(otp) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(otp, salt);
}

async function verifyOtp(otp, otpHash) {
  if (!otpHash) return false;
  return bcrypt.compare(String(otp), otpHash);
}

module.exports = { generateOtp, hashOtp, verifyOtp };
