const { makeApp, loginViaOtp, authHeader, ROLES } = require('./_helpers');

describe('SHOPS', () => {
  test('Register shop', async () => {
    const { api } = makeApp();

    const shopOwner = await loginViaOtp(api, { phone: '+910000010001', role: ROLES.SHOP_OWNER });
    const res = await api
      .post('/api/v1/shops/register')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'My Test Shop', address: { city: 'X', state: 'Y', pincode: '123456' } });

    expect(res.status).toBe(201);
    expect(res.body.shop.name).toBe('My Test Shop');
    expect(res.body.shop.isApproved).toBe(false);
  });

  test('Admin approves shop', async () => {
    const { api } = makeApp();

    const admin = await loginViaOtp(api, { phone: '+910000010002', role: ROLES.ADMIN });
    const shopOwner = await loginViaOtp(api, { phone: '+910000010003', role: ROLES.SHOP_OWNER });

    const reg = await api
      .post('/api/v1/shops/register')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Approve Me', address: { city: 'X', state: 'Y', pincode: '123456' } });

    const shopId = reg.body.shop._id;

    const approve = await api.put(`/api/v1/admin/shops/${shopId}/approve`).set(authHeader(admin.accessToken)).send({});
    expect(approve.status).toBe(200);
    expect(approve.body.shop.isApproved).toBe(true);
  });

  test('Shop adds product', async () => {
    const { api } = makeApp();

    // Create/approve shop
    const admin = await loginViaOtp(api, { phone: '+910000010004', role: ROLES.ADMIN });
    const shopOwner = await loginViaOtp(api, { phone: '+910000010005', role: ROLES.SHOP_OWNER });

    const reg = await api
      .post('/api/v1/shops/register')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Shop With Products', address: { city: 'X', state: 'Y', pincode: '123456' } });

    const shopId = reg.body.shop._id;
    await api.put(`/api/v1/admin/shops/${shopId}/approve`).set(authHeader(admin.accessToken)).send({});

    const create = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Milk', price: 55, stockQty: 10 });

    expect(create.status).toBe(201);
    expect(create.body.product.name).toBe('Milk');
  });

  test('Unauthorized user tries to add product → 403/401', async () => {
    const { api } = makeApp();

    const customer = await loginViaOtp(api, { phone: '+910000010006', role: ROLES.CUSTOMER });

    const res = await api
      .post('/api/v1/shops/products')
      .set(authHeader(customer.accessToken))
      .send({ name: 'Should Fail', price: 10, stockQty: 1 });

    // roleMiddleware returns 403 for authenticated non-shop-owner
    expect(res.status).toBe(403);
  });
});
