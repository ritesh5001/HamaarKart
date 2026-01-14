const request = require('supertest');

const { createApp } = require('../src/app');
const { ROLES } = require('../src/utils/constants');

function makeApp() {
  const app = createApp();
  return { app, api: request(app) };
}

async function loginViaOtp(api, { phone, role }) {
  const send = await api.post('/api/v1/auth/send-otp').send({ phone, role });
  expect(send.status).toBe(200);
  expect(send.body.otp).toBeTruthy();

  const verify = await api.post('/api/v1/auth/verify-otp').send({ phone, otp: send.body.otp });
  expect(verify.status).toBe(200);
  expect(verify.body.tokens?.accessToken).toBeTruthy();
  expect(verify.body.tokens?.refreshToken).toBeTruthy();

  return {
    accessToken: verify.body.tokens.accessToken,
    refreshToken: verify.body.tokens.refreshToken,
    user: verify.body.user,
  };
}

function authHeader(accessToken) {
  return { Authorization: `Bearer ${accessToken}` };
}

async function createApprovedShopFlow(api) {
  const admin = await loginViaOtp(api, { phone: '+910000000001', role: ROLES.ADMIN });
  const shopOwner = await loginViaOtp(api, { phone: '+910000000002', role: ROLES.SHOP_OWNER });

  const reg = await api
    .post('/api/v1/shops/register')
    .set(authHeader(shopOwner.accessToken))
    .send({ name: 'Test Shop', address: { city: 'X', state: 'Y', pincode: '123456' } });

  expect(reg.status).toBe(201);
  const shopId = reg.body.shop._id;

  const approve = await api
    .put(`/api/v1/admin/shops/${shopId}/approve`)
    .set(authHeader(admin.accessToken))
    .send({});

  expect(approve.status).toBe(200);
  expect(approve.body.shop.isApproved).toBe(true);

  return { admin, shopOwner, shopId };
}

module.exports = { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES };
