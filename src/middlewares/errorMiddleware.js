const { AppError } = require('../utils/AppError');
const { logger } = require('../utils/logger');

function errorHandler(err, req, res, next) {
  const isAppError = err instanceof AppError;

  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : 'INTERNAL_ERROR';

  if (!isAppError) {
    logger.error('Unhandled error', {
      path: req.originalUrl,
      method: req.method,
      message: err?.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err?.stack,
    });
  }

  res.status(statusCode).json({
    message: err?.message || 'Something went wrong',
    code,
    details: isAppError ? err.details : undefined,
  });
}

module.exports = { errorHandler };
