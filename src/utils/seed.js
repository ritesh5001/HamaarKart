require('dotenv').config();

const { connectDB } = require('../config/db');
const User = require('../models/User');
const Shop = require('../models/Shop');
const Category = require('../models/Category');
const Product = require('../models/Product');

const { ROLES } = require('./constants');
const { logger } = require('./logger');

async function run() {
  await connectDB();

  const adminPhone = process.env.SEED_ADMIN_PHONE || '+919999999999';
  const shopOwnerPhone = process.env.SEED_SHOP_OWNER_PHONE || '+919888888888';
  const deliveryPhone = process.env.SEED_DELIVERY_PHONE || '+919777777777';
  const customerPhone = process.env.SEED_CUSTOMER_PHONE || '+919666666666';

  const admin = await User.findOneAndUpdate(
    { phone: adminPhone },
    { $set: { phone: adminPhone, name: 'Admin', role: ROLES.ADMIN, isActive: true, isBlocked: false } },
    { upsert: true, new: true }
  );

  const shopOwner = await User.findOneAndUpdate(
    { phone: shopOwnerPhone },
    { $set: { phone: shopOwnerPhone, name: 'Shop Owner', role: ROLES.SHOP_OWNER, isActive: true, isBlocked: false } },
    { upsert: true, new: true }
  );

  const deliveryBoy = await User.findOneAndUpdate(
    { phone: deliveryPhone },
    {
      $set: {
        phone: deliveryPhone,
        name: 'Delivery Boy',
        role: ROLES.DELIVERY_BOY,
        isActive: true,
        isBlocked: false,
        deliveryProfile: { isAvailable: true, vehicleType: 'BIKE', totalCashCollected: 0 },
      },
    },
    { upsert: true, new: true }
  );

  const customer = await User.findOneAndUpdate(
    { phone: customerPhone },
    { $set: { phone: customerPhone, name: 'Customer', role: ROLES.CUSTOMER, isActive: true, isBlocked: false } },
    { upsert: true, new: true }
  );

  let shop = await Shop.findOne({ ownerUserId: shopOwner._id });
  if (!shop) {
    shop = await Shop.create({
      ownerUserId: shopOwner._id,
      name: 'HamaarMart Demo Shop',
      phone: shopOwner.phone,
      address: { city: 'DemoCity', state: 'DemoState', pincode: '000000' },
      isApproved: true,
      isActive: true,
    });
  } else {
    shop.isApproved = true;
    await shop.save();
  }

  shopOwner.shopId = shop._id;
  await shopOwner.save();

  const catNames = ['Grocery', 'Dairy', 'Snacks'];
  const categories = [];
  for (const name of catNames) {
    const c = await Category.findOneAndUpdate(
      { name },
      { $set: { name, description: `${name} items`, isActive: true } },
      { upsert: true, new: true }
    );
    categories.push(c);
  }

  const demoProducts = [
    { name: 'Rice (1kg)', price: 60, stockQty: 50, categoryId: categories[0]._id },
    { name: 'Milk (1L)', price: 55, stockQty: 40, categoryId: categories[1]._id },
    { name: 'Chips', price: 20, stockQty: 100, categoryId: categories[2]._id },
  ];

  for (const p of demoProducts) {
    await Product.findOneAndUpdate(
      { shopId: shop._id, name: p.name },
      { $set: { ...p, shopId: shop._id, isActive: true } },
      { upsert: true, new: true }
    );
  }

  logger.info('Seed completed', {
    adminPhone,
    shopOwnerPhone,
    deliveryPhone,
    customerPhone,
    shopId: String(shop._id),
    deliveryBoyId: String(deliveryBoy._id),
    customerId: String(customer._id),
  });

  process.exit(0);
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
