import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { UserPreferences } from '../models/UserPreferences.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function registerUser(req, res, next) {
  try {
    const { fullName, email, password, villageOrDistrict, preferredLanguage } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists.', {
        statusCode: 409,
        code: MESSAGE_CODES.AUTH_EMAIL_EXISTS,
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      villageOrDistrict,
      preferredLanguage,
      role: 'farmer',
    });

    const preferences = await UserPreferences.create({
      user: user._id,
      preferredLanguage,
      savedLocation: { name: villageOrDistrict, lat: null, lng: null },
    });

    const token = signAuthToken(user, { rememberMe: false });

    return sendSuccess(res, {
      statusCode: 201,
      code: MESSAGE_CODES.AUTH_REGISTER_SUCCESS,
      message: 'Account registered successfully.',
      data: {
        token,
        user: user.toSafeProfile(),
        preferences,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function loginUser(req, res, next) {
  try {
    const { email, password, rememberMe } = req.validatedBody;
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      throw new AppError('Invalid email or password.', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
      });
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      throw new AppError('Invalid email or password.', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    let preferences = await UserPreferences.findOne({ user: user._id });
    if (!preferences) {
      preferences = await UserPreferences.create({
        user: user._id,
        preferredLanguage: user.preferredLanguage,
      });
    }

    const token = signAuthToken(user, { rememberMe });

    return sendSuccess(res, {
      code: MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      message: 'Signed in successfully.',
      data: {
        token,
        user: user.toSafeProfile(),
        preferences,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logoutUser(req, res, next) {
  try {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    return sendSuccess(res, {
      code: MESSAGE_CODES.AUTH_LOGOUT_SUCCESS,
      message: 'Logged out successfully.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    let preferences = await UserPreferences.findOne({ user: req.user._id });
    if (!preferences) {
      preferences = await UserPreferences.create({
        user: req.user._id,
        preferredLanguage: req.user.preferredLanguage,
      });
    }

    return sendSuccess(res, {
      code: 'OK',
      message: 'Authenticated user profile',
      data: {
        user: req.user.toSafeProfile(),
        preferences,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function requestPasswordReset(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    code: 'PASSWORD_RESET_EMAIL_NOT_CONFIGURED',
    message:
      'Transactional email delivery is not configured in this environment. Contact your system administrator or configure an SMTP provider to enable automated reset links.',
    data: {
      configured: false,
      emailChecked: req.validatedBody.email,
    },
  });
}
