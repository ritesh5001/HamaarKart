const { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES } = require('./_helpers');

const Order = require('../src/models/Order');
const { ORDER_STATUS } = require('../src/utils/constants');

describe('DELIVERY', () => {
  test('Rider gets assigned order (on READY)', async () => {
    const { api } = makeApp();

    const rider = await loginViaOtp(api, { phone: '+910000040001', role: ROLES.DELIVERY_BOY });

    const User = require('../src/models/User');
    await User.updateOne({ _id: rider.user.id }, { $set: { 'deliveryProfile.isAvailable': true } });

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Curd', price: 45, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000040002', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    await api.put(`/api/v1/shops/orders/${orderId}/accept`).set(authHeader(shopOwner.accessToken)).send({});
    const ready = await api.put(`/api/v1/shops/orders/${orderId}/ready`).set(authHeader(shopOwner.accessToken)).send({});

    expect(ready.status).toBe(200);
    expect(ready.body.order.deliveryBoyUserId).toBeTruthy();
  });

  test('Rider updates pickup and delivers', async () => {
    const { api } = makeApp();

    const rider = await loginViaOtp(api, { phone: '+910000040003', role: ROLES.DELIVERY_BOY });
    const User = require('../src/models/User');
    await User.updateOne({ _id: rider.user.id }, { $set: { 'deliveryProfile.isAvailable': true } });

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Oil', price: 120, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000040004', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    await api.put(`/api/v1/shops/orders/${orderId}/accept`).set(authHeader(shopOwner.accessToken)).send({});
    await api.put(`/api/v1/shops/orders/${orderId}/ready`).set(authHeader(shopOwner.accessToken)).send({});

    // Force assignment to our rider (assignment uses "latest available"; ensure it picks our rider)
    await Order.updateOne({ _id: orderId }, { $set: { deliveryBoyUserId: rider.user.id } });

    const pickup = await api
      .put(`/api/v1/delivery/orders/${orderId}/pickup`)
      .set(authHeader(rider.accessToken))
      .send({});

    expect(pickup.status).toBe(200);
    expect(pickup.body.order.status).toBe(ORDER_STATUS.OUT_FOR_DELIVERY);

    const delivered = await api
      .put(`/api/v1/delivery/orders/${orderId}/delivered`)
      .set(authHeader(rider.accessToken))
      .send({});

    expect(delivered.status).toBe(200);
    expect(delivered.body.order.status).toBe(ORDER_STATUS.DELIVERED);
  });

  test('Wrong rider tries to update → ❌', async () => {
    const { api } = makeApp();

    const rider1 = await loginViaOtp(api, { phone: '+910000040005', role: ROLES.DELIVERY_BOY });
    const rider2 = await loginViaOtp(api, { phone: '+910000040006', role: ROLES.DELIVERY_BOY });

    const User = require('../src/models/User');
    await User.updateOne({ _id: rider1.user.id }, { $set: { 'deliveryProfile.isAvailable': true } });

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Soap', price: 25, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000040007', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;
    await api.put(`/api/v1/shops/orders/${orderId}/accept`).set(authHeader(shopOwner.accessToken)).send({});
    await api.put(`/api/v1/shops/orders/${orderId}/ready`).set(authHeader(shopOwner.accessToken)).send({});

    await Order.updateOne({ _id: orderId }, { $set: { deliveryBoyUserId: rider1.user.id } });

    const pickup = await api
      .put(`/api/v1/delivery/orders/${orderId}/pickup`)
      .set(authHeader(rider2.accessToken))
      .send({});

    expect(pickup.status).toBe(404);
  });
});
