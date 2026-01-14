const { validationResult } = require('express-validator');
const { AppError } = require('../utils/AppError');

function validateMiddleware(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return next(new AppError('Validation error', 400, 'VALIDATION_ERROR', result.array()));
}

module.exports = { validateMiddleware };
