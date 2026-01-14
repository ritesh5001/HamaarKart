const crypto = require('crypto');

const { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES } = require('./_helpers');

const Payment = require('../src/models/Payment');

describe('PAYMENTS', () => {
  test('COD flow success (delivery marks delivered sets isPaid)', async () => {
    const { api } = makeApp();

    const rider = await loginViaOtp(api, { phone: '+910000050001', role: ROLES.DELIVERY_BOY });
    const User = require('../src/models/User');
    await User.updateOne({ _id: rider.user.id }, { $set: { 'deliveryProfile.isAvailable': true } });

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Biscuits', price: 10, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000050002', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'COD', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    await api.put(`/api/v1/shops/orders/${orderId}/accept`).set(authHeader(shopOwner.accessToken)).send({});
    await api.put(`/api/v1/shops/orders/${orderId}/ready`).set(authHeader(shopOwner.accessToken)).send({});

    const Order = require('../src/models/Order');
    await Order.updateOne({ _id: orderId }, { $set: { deliveryBoyUserId: rider.user.id } });

    await api.put(`/api/v1/delivery/orders/${orderId}/pickup`).set(authHeader(rider.accessToken)).send({});
    const delivered = await api.put(`/api/v1/delivery/orders/${orderId}/delivered`).set(authHeader(rider.accessToken)).send({});

    expect(delivered.status).toBe(200);
    expect(delivered.body.order.isPaid).toBe(true);
  });

  test('UPI/Razorpay order created', async () => {
    const { api } = makeApp();

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Tea', price: 100, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000050003', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'RAZORPAY', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    const pay = await api
      .post('/api/v1/payments/create-order')
      .set(authHeader(customer.accessToken))
      .send({ orderId });

    expect(pay.status).toBe(200);
    expect(pay.body.razorpay.order.id).toBeTruthy();
  });

  test('Payment verification webhook mocked', async () => {
    const { api } = makeApp();

    const signature = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(JSON.stringify({ event: 'test' })).digest('hex');

    const res = await api
      .post('/api/v1/payments/webhook')
      .set({ 'x-razorpay-signature': signature })
      .send({ event: 'test' });

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
  });

  test('Payment verify signature flow updates Payment + Order', async () => {
    const { api } = makeApp();

    const { shopOwner, shopId } = await createApprovedShopFlow(api);

    const productRes = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Salt', price: 20, stockQty: 10 });

    const customer = await loginViaOtp(api, { phone: '+910000050004', role: ROLES.CUSTOMER });

    const orderRes = await api
      .post('/api/v1/orders')
      .set(authHeader(customer.accessToken))
      .send({ shopId, paymentMethod: 'RAZORPAY', items: [{ productId: productRes.body.product._id, qty: 1 }] });

    const orderId = orderRes.body.order._id;

    const payCreate = await api
      .post('/api/v1/payments/create-order')
      .set(authHeader(customer.accessToken))
      .send({ orderId });

    const razorpayOrderId = payCreate.body.razorpay.order.id;
    const razorpayPaymentId = 'pay_test_1';
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const razorpaySignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(body).digest('hex');

    const verify = await api
      .post('/api/v1/payments/verify')
      .set(authHeader(customer.accessToken))
      .send({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature });

    expect(verify.status).toBe(200);
    expect(verify.body.payment.status).toBe('CAPTURED');

    const doc = await Payment.findOne({ orderId });
    expect(doc).toBeTruthy();
    expect(doc.status).toBe('CAPTURED');
  });
});
