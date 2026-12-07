import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export function signAuthToken(user, { rememberMe = false } = {}) {
  if (!env.JWT_SECRET) {
    throw new AppError('JWT secret is not configured on the server', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_DATABASE_UNAVAILABLE,
    });
  }
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion || 0,
    },
    env.JWT_SECRET,
    { expiresIn: rememberMe ? '30d' : '24h' }
  );
}

export function requireDatabase(req, res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new AppError('Database is not connected. Configure MONGODB_URI in backend/.env.', {
        statusCode: 503,
        code: MESSAGE_CODES.SERVICE_DATABASE_UNAVAILABLE,
      })
    );
  }
  return next();
}

export async function requireAuth(req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      throw new AppError('Database is unavailable', {
        statusCode: 503,
        code: MESSAGE_CODES.SERVICE_DATABASE_UNAVAILABLE,
      });
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      throw new AppError('Authentication required', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_UNAUTHORIZED,
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user || (user.tokenVersion || 0) !== (decoded.tv ?? 0)) {
      throw new AppError('Session is invalid or expired', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_UNAUTHORIZED,
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(
      new AppError('Invalid or expired authentication token', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_UNAUTHORIZED,
      })
    );
  }
}

export async function optionalAuth(req, res, next) {
  try {
    if (!isDatabaseConnected()) return next();
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token || !env.JWT_SECRET) return next();

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (user && (user.tokenVersion || 0) === (decoded.tv ?? 0)) {
      req.user = user;
    }
    return next();
  } catch {
    return next();
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new AppError('Authentication required', {
          statusCode: 401,
          code: MESSAGE_CODES.AUTH_UNAUTHORIZED,
        })
      );
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Insufficient role permissions for this action', {
          statusCode: 403,
          code: MESSAGE_CODES.AUTH_FORBIDDEN,
        })
      );
    }
    return next();
  };
}
