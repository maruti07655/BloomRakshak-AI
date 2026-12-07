import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utilities/AppError.js';
import { sendError } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 8 MB limit.'
        : err.message || 'Image upload failed.';
    return sendError(res, {
      statusCode: 400,
      code: MESSAGE_CODES.INVALID_IMAGE_FILE,
      message: msg,
    });
  }

  if (err?.name === 'ValidationError') {
    return sendError(res, {
      statusCode: 400,
      code: MESSAGE_CODES.VALIDATION_ERROR,
      message: 'Database validation failed',
      details: Object.values(err.errors || {}).map((e) => e.message),
    });
  }

  if (err?.code === 11000) {
    return sendError(res, {
      statusCode: 409,
      code: MESSAGE_CODES.AUTH_EMAIL_EXISTS,
      message: 'A record with this unique identifier already exists.',
    });
  }

  if (err?.name === 'CastError') {
    return sendError(res, {
      statusCode: 400,
      code: MESSAGE_CODES.VALIDATION_ERROR,
      message: 'Invalid identifier format.',
    });
  }

  if (env.NODE_ENV !== 'production') {
    console.error('[BloomRakshak Error]', err);
  }

  return sendError(res, {
    statusCode: err?.statusCode || 500,
    code: err?.code || 'INTERNAL_ERROR',
    message: err?.message || 'An unexpected server error occurred.',
  });
}
