const jwt = require('jsonwebtoken');

const { logger } = require('../utils/logger');

function registerSocketHandlers(io) {
  io.use((socket, next) => {
    try {
      const authHeader = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
      if (!token) return next();

      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = { id: payload.sub, role: payload.role, shopId: payload.shopId || null };
      return next();
    } catch (e) {
      // Allow connection without auth; client can still receive public events if any.
      return next();
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    if (user?.id) {
      socket.join(`user:${user.id}`);
      if (user.shopId) socket.join(`shop:${user.shopId}`);
      socket.join(`role:${user.role}`);
    }

    socket.on('disconnect', () => {
      // no-op
    });
  });

  logger.info('Socket.IO handlers registered');
}

function emitToUser(io, userId, event, payload) {
  io.to(`user:${userId}`).emit(event, payload);
}

function emitToShop(io, shopId, event, payload) {
  io.to(`shop:${shopId}`).emit(event, payload);
}

module.exports = { registerSocketHandlers, emitToUser, emitToShop };
