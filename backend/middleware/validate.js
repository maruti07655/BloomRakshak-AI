import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError('Validation failed', {
          statusCode: 400,
          code: MESSAGE_CODES.VALIDATION_ERROR,
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        })
      );
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new AppError('Invalid query parameters', {
          statusCode: 400,
          code: MESSAGE_CODES.VALIDATION_ERROR,
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        })
      );
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
