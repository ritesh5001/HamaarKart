const { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES } = require('./_helpers');

const Category = require('../src/models/Category');

describe('PRODUCTS', () => {
  test('Search product', async () => {
    const { api } = makeApp();

    const { admin, shopOwner, shopId } = await createApprovedShopFlow(api);

    // Create a category via admin
    const cat = await api
      .post('/api/v1/categories')
      .set(authHeader(admin.accessToken))
      .send({ name: 'Dairy', description: 'Dairy items' });
    expect(cat.status).toBe(201);

    await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Milk (1L)', price: 55, stockQty: 10, categoryId: cat.body.category._id });

    const search = await api.get('/api/v1/products/search?q=Milk');
    expect(search.status).toBe(200);
    expect(search.body.products.length).toBeGreaterThan(0);
  });

  test('Update stock', async () => {
    const { api } = makeApp();
    const { shopOwner } = await createApprovedShopFlow(api);

    const created = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Rice', price: 60, stockQty: 5 });

    const productId = created.body.product._id;

    const updated = await api
      .put(`/api/v1/shops/products/${productId}`)
      .set(authHeader(shopOwner.accessToken))
      .send({ stockQty: 50 });

    expect(updated.status).toBe(200);
    expect(updated.body.product.stockQty).toBe(50);
  });

  test('Blocked shop cannot update → 401', async () => {
    const { api } = makeApp();

    const { admin, shopOwner } = await createApprovedShopFlow(api);

    const created = await api
      .post('/api/v1/shops/products')
      .set(authHeader(shopOwner.accessToken))
      .send({ name: 'Chips', price: 20, stockQty: 10 });

    const productId = created.body.product._id;

    // Admin blocks the shop owner user
    await api.put(`/api/v1/admin/users/${shopOwner.user.id}/block`).set(authHeader(admin.accessToken)).send({});

    // authMiddleware rejects blocked user
    const updated = await api
      .put(`/api/v1/shops/products/${productId}`)
      .set(authHeader(shopOwner.accessToken))
      .send({ stockQty: 99 });

    expect(updated.status).toBe(401);
  });

  test('Admin-only category mutation enforced', async () => {
    const { api } = makeApp();

    const customer = await loginViaOtp(api, { phone: '+910000020001', role: ROLES.CUSTOMER });

    const res = await api
      .post('/api/v1/categories')
      .set(authHeader(customer.accessToken))
      .send({ name: 'ShouldNotCreate' });

    expect(res.status).toBe(403);

    // sanity: can still list categories
    await Category.create({ name: 'Public', description: 'Public', isActive: true });
    const list = await api.get('/api/v1/categories');
    expect(list.status).toBe(200);
    expect(list.body.categories.length).toBe(1);
  });
});
