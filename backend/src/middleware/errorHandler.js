import mongoose from 'mongoose';
import { ApiError } from '../utils/apiError.js';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      code: err.code,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid identifier format',
      code: 'INVALID_ID',
    });
  }

  if (err?.code === 11000) {
    return sendError(res, {
      statusCode: 409,
      message: 'Resource already exists',
      code: 'DUPLICATE_RESOURCE',
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON request body',
      code: 'INVALID_JSON',
    });
  }

  if (err?.message === 'Not allowed by CORS') {
    return sendError(res, {
      statusCode: 403,
      message: 'Origin not allowed by CORS policy',
      code: 'CORS_FORBIDDEN',
    });
  }

  logger.error('Unhandled application error', {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl,
    error: err?.message,
    stack: env.isProduction ? undefined : err?.stack,
  });

  return sendError(res, {
    statusCode: 500,
    message: 'An unexpected error occurred',
    code: 'INTERNAL_ERROR',
  });
}
