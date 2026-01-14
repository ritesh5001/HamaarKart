const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let mongo;

// Mocks: external services must never call network during tests.
jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => {
    return {
      orders: {
        create: jest.fn().mockResolvedValue({
          id: 'order_test_razorpay_1',
          amount: 1000,
          currency: 'INR',
          receipt: 'order_receipt',
        }),
      },
    };
  });
});

jest.mock('firebase-admin', () => {
  return {
    initializeApp: jest.fn(),
    credential: { cert: jest.fn() },
    messaging: jest.fn(() => ({ send: jest.fn() })),
  };
});

beforeAll(async () => {
  process.env.NODE_ENV = 'test';

  // App env defaults for tests
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';
  process.env.JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
  process.env.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
  process.env.RETURN_OTP_IN_RESPONSE = 'true';
  process.env.OTP_TTL_MS = process.env.OTP_TTL_MS || String(5 * 60 * 1000);
  process.env.RATE_LIMIT_WINDOW_MS = process.env.RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000);
  process.env.RATE_LIMIT_MAX = process.env.RATE_LIMIT_MAX || '10000';

  process.env.RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_key';
  process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret';
  process.env.RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_secret';

  mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = mongo.getUri();

  await mongoose.connect(uri);
});

afterEach(async () => {
  // Ensure test independence
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});
