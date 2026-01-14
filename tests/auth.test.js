const jwt = require('jsonwebtoken');

const { makeApp, loginViaOtp, authHeader, ROLES } = require('./_helpers');
const { generateOtp } = require('../src/services/otpService');
const { signAccessToken } = require('../src/services/tokenService');
const User = require('../src/models/User');

describe('AUTH', () => {
  test('Send OTP → success', async () => {
    const { api } = makeApp();

    const res = await api.post('/api/v1/auth/send-otp').send({ phone: '+911111111111', role: ROLES.CUSTOMER });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('OTP sent');
    expect(res.body.otp).toBeTruthy();
  });

  test('Verify OTP → returns JWT', async () => {
    const { api } = makeApp();

    const { accessToken, refreshToken } = await loginViaOtp(api, { phone: '+922222222222', role: ROLES.CUSTOMER });
    expect(typeof accessToken).toBe('string');
    expect(typeof refreshToken).toBe('string');
  });

  test('Access protected route without token → 401', async () => {
    const { api } = makeApp();
    const res = await api.get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  test('Access admin route with customer token → 403', async () => {
    const { api } = makeApp();
    const customer = await loginViaOtp(api, { phone: '+933333333333', role: ROLES.CUSTOMER });

    const res = await api.get('/api/v1/admin/dashboard').set(authHeader(customer.accessToken));
    expect(res.status).toBe(403);
  });

  test('Invalid JWT → 401', async () => {
    const { api } = makeApp();
    const res = await api.get('/api/v1/auth/me').set({ Authorization: 'Bearer not_a_jwt' });
    expect(res.status).toBe(401);
  });

  test('Expired token → 401', async () => {
    const { api } = makeApp();

    const user = await User.create({ phone: '+944444444444', role: ROLES.CUSTOMER, isActive: true, isBlocked: false });
    const expired = jwt.sign({ sub: String(user._id) }, process.env.JWT_ACCESS_SECRET, { expiresIn: '-10s' });

    const res = await api.get('/api/v1/auth/me').set({ Authorization: `Bearer ${expired}` });
    expect(res.status).toBe(401);
  });

  test('Rate limiting → 429 after exceeding limit', async () => {
    // Create app with small rate limit by temporarily overriding env.
    const prev = process.env.RATE_LIMIT_MAX;
    process.env.RATE_LIMIT_MAX = '3';

    const { api } = makeApp();

    await api.get('/health');
    await api.get('/health');
    await api.get('/health');
    const res = await api.get('/health');

    expect(res.status).toBe(429);

    process.env.RATE_LIMIT_MAX = prev;
  });
});

describe('AUTH unit tests', () => {
  test('OTP generator returns 6 digits', () => {
    const otp = generateOtp();
    expect(otp).toMatch(/^\d{6}$/);
  });

  test('Token service creates verifiable access token', async () => {
    const user = await User.create({ phone: '+955555555555', role: ROLES.CUSTOMER, isActive: true, isBlocked: false });
    const token = signAccessToken(user);
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    expect(payload.sub).toBe(String(user._id));
  });
});
