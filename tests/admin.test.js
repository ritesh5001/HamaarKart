const { makeApp, loginViaOtp, authHeader, createApprovedShopFlow, ROLES } = require('./_helpers');

describe('ADMIN', () => {
  test('Admin can approve shop', async () => {
    const { api } = makeApp();

    const { admin, shopId } = await createApprovedShopFlow(api);

    const approve = await api.put(`/api/v1/admin/shops/${shopId}/approve`).set(authHeader(admin.accessToken)).send({});
    expect(approve.status).toBe(200);
    expect(approve.body.shop.isApproved).toBe(true);
  });

  test('Non-admin cannot access dashboard', async () => {
    const { api } = makeApp();

    const customer = await loginViaOtp(api, { phone: '+910000060001', role: ROLES.CUSTOMER });
    const res = await api.get('/api/v1/admin/dashboard').set(authHeader(customer.accessToken));

    expect(res.status).toBe(403);
  });

  test('Reports return correct data shape', async () => {
    const { api } = makeApp();

    const admin = await loginViaOtp(api, { phone: '+910000060002', role: ROLES.ADMIN });

    const sales = await api.get('/api/v1/admin/reports/sales').set(authHeader(admin.accessToken));
    expect(sales.status).toBe(200);
    expect(sales.body.report).toHaveProperty('totalSales');
    expect(sales.body.report).toHaveProperty('deliveredOrders');

    const orders = await api.get('/api/v1/admin/reports/orders').set(authHeader(admin.accessToken));
    expect(orders.status).toBe(200);
    expect(Array.isArray(orders.body.byStatus)).toBe(true);
  });

  test('Missing role (no token) cannot access admin routes → 401', async () => {
    const { api } = makeApp();
    const res = await api.get('/api/v1/admin/dashboard');
    expect(res.status).toBe(401);
  });
});
