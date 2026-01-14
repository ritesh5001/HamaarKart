const { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES } = require('./_helpers');

const Order = require('../src/models/Order');
const { ORDER_STATUS } = require('../src/utils/constants');

describe('ORDERS', () => {
  test('Customer places order', async () => {
    const { api } = makeApp();

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Bread', price: 30, stockQty: 10 });

    const productId = productRes.body.product._id;

    const customer = await loginViaOtp(api, { phone: '+910000030001', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId, qty: 1 }] });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.status).toBe(ORDER_STATUS.PLACED);
  });

  test('Shop accepts order', async () => {
    const { api } = makeApp();

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Eggs', price: 6, stockQty: 12 });

    const productId = productRes.body.product._id;

    const customer = await loginViaOtp(api, { phone: '+910000030002', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId, qty: 2 }] });

    const orderId = orderRes.body.order._id;

    const accept = await api
      .put(`/api/v1/shops/orders/${orderId}/accept`)
      .set(authHeader(shopOwner.accessToken))
      .send({});

    expect(accept.status).toBe(200);
    expect(accept.body.order.status).toBe(ORDER_STATUS.ACCEPTED);
  });

  test('Cancel after READY → ❌', async () => {
    const { api } = makeApp();

    const deliveryBoy = await loginViaOtp(api, { phone: '+910000030099', role: ROLES.DELIVERY_BOY });

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Sugar', price: 40, stockQty: 10 });

    const productId = productRes.body.product._id;

    const customer = await loginViaOtp(api, { phone: '+910000030003', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    await api.put(`/api/v1/shops/orders/${orderId}/accept`).set(authHeader(shopOwner.accessToken)).send({});

    // Make delivery boy available so assignment can happen on READY
    // Our assignment uses DB query (isAvailable true); set via direct update is fine.
    // But easiest is to create that user with available profile; already done in login's user model defaults.
    // Ensure availability:
    const User = require('../src/models/User');
    await User.updateOne({ _id: deliveryBoy.user.id }, { $set: { 'deliveryProfile.isAvailable': true } });

    await api.put(`/api/v1/shops/orders/${orderId}/ready`).set(authHeader(shopOwner.accessToken)).send({});

    const cancel = await api
      .put(`/api/v1/orders/${orderId}/cancel`)
      .set(authHeader(customer.accessToken))
      .send({ reason: 'changed mind' });

    expect(cancel.status).toBe(400);
  });
});
