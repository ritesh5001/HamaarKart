const admin = require('firebase-admin');

const Notification = require('../models/Notification');
const { emitToUser, emitToShop } = require('./socketService');
const { logger } = require('../utils/logger');

let firebaseInitialized = false;

function initFirebase() {
  if (firebaseInitialized) return;

  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!serviceAccountPath) {
    logger.warn('Firebase not initialized: FIREBASE_SERVICE_ACCOUNT_PATH missing');
    return;
  }

  // eslint-disable-next-line import/no-dynamic-require, global-require
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  firebaseInitialized = true;
  logger.info('Firebase initialized');
}

async function notifyUser({ io, userId, type, title, message, data, channel = 'SOCKET' }) {
  const doc = await Notification.create({ userId, type, title, message, data, channel });

  if (io) {
    emitToUser(io, String(userId), type, { notification: doc });
  }

  // Push structure ready; token management will be added later in User profile.
  if (channel === 'PUSH') {
    initFirebase();
  }

  return doc;
}

async function notifyShop({ io, shopId, type, message, data }) {
  if (io) {
    emitToShop(io, String(shopId), type, { message, data });
  }
}

module.exports = { notifyUser, notifyShop, initFirebase };
