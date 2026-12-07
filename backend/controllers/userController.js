import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { UserPreferences } from '../models/UserPreferences.js';
import { Farm } from '../models/Farm.js';
import { Crop } from '../models/Crop.js';
import { Scan } from '../models/Scan.js';
import { DiseaseReport } from '../models/DiseaseReport.js';
import { Notification } from '../models/Notification.js';
import { ExpertReview } from '../models/ExpertReview.js';
import { ChatSession } from '../models/ChatSession.js';
import { WeatherRiskAssessment } from '../models/WeatherRiskAssessment.js';
import { signAuthToken } from '../middleware/auth.js';
import { deleteStoredImage } from '../services/cloudinaryService.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function updateProfile(req, res, next) {
  try {
    const updates = req.validatedBody;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (updates.preferredLanguage) {
      await UserPreferences.findOneAndUpdate(
        { user: req.user._id },
        { $set: { preferredLanguage: updates.preferredLanguage } },
        { upsert: true }
      );
    }

    return sendSuccess(res, {
      code: MESSAGE_CODES.PROFILE_UPDATED,
      message: 'Profile updated successfully.',
      data: { user: user.toSafeProfile() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updatePreferences(req, res, next) {
  try {
    const payload = req.validatedBody;
    const existing = await UserPreferences.findOne({ user: req.user._id });
    const merged = {
      preferredLanguage: payload.preferredLanguage ?? existing?.preferredLanguage ?? req.user.preferredLanguage,
      savedLocation: payload.savedLocation
        ? { ...(existing?.savedLocation?.toObject?.() || {}), ...payload.savedLocation }
        : existing?.savedLocation,
      notificationPreferences: payload.notificationPreferences
        ? {
            ...(existing?.notificationPreferences?.toObject?.() || {}),
            ...payload.notificationPreferences,
          }
        : existing?.notificationPreferences,
      accessibility: payload.accessibility
        ? { ...(existing?.accessibility?.toObject?.() || {}), ...payload.accessibility }
        : existing?.accessibility,
      theme: payload.theme ?? existing?.theme ?? 'light',
      privacy: payload.privacy
        ? { ...(existing?.privacy?.toObject?.() || {}), ...payload.privacy }
        : existing?.privacy,
    };

    const prefs = await UserPreferences.findOneAndUpdate(
      { user: req.user._id },
      { $set: merged },
      { new: true, upsert: true }
    );

    if (payload.preferredLanguage) {
      await User.updateOne({ _id: req.user._id }, { $set: { preferredLanguage: payload.preferredLanguage } });
    }

    return sendSuccess(res, {
      code: MESSAGE_CODES.PREFERENCES_UPDATED,
      message: 'Preferences updated successfully.',
      data: { preferences: prefs },
    });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await User.findById(req.user._id).select('+passwordHash');
    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      throw new AppError('Current password is incorrect.', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const token = signAuthToken(user, { rememberMe: false });
    return sendSuccess(res, {
      code: MESSAGE_CODES.AUTH_PASSWORD_UPDATED,
      message: 'Password updated successfully.',
      data: { token },
    });
  } catch (err) {
    return next(err);
  }
}

export async function exportUserData(req, res, next) {
  try {
    const userId = req.user._id;
    const [preferences, farms, crops, scans, reviews, notifications, chatSessions] = await Promise.all([
      UserPreferences.findOne({ user: userId }).lean(),
      Farm.find({ owner: userId }).lean(),
      Crop.find({ owner: userId }).lean(),
      Scan.find({ owner: userId }).lean(),
      ExpertReview.find({ farmer: userId }).lean(),
      Notification.find({ user: userId }).lean(),
      ChatSession.find({ owner: userId }).lean(),
    ]);

    return sendSuccess(res, {
      code: 'DATA_EXPORT',
      message: 'User agricultural data export',
      data: {
        exportedAt: new Date().toISOString(),
        profile: req.user.toSafeProfile(),
        preferences,
        farms,
        crops,
        scans,
        reviews,
        notifications,
        chatSessions,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAccount(req, res, next) {
  try {
    const { password } = req.body || {};
    if (!password) {
      throw new AppError('Password confirmation is required to delete your account.', {
        statusCode: 400,
        code: MESSAGE_CODES.VALIDATION_ERROR,
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const valid = await user.comparePassword(password);
    if (!valid) {
      throw new AppError('Password verification failed.', {
        statusCode: 401,
        code: MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
      });
    }

    const userScans = await Scan.find({ owner: user._id }).lean();
    await Promise.all(userScans.map((s) => deleteStoredImage(s.image)));

    await Promise.all([
      Farm.deleteMany({ owner: user._id }),
      Crop.deleteMany({ owner: user._id }),
      Scan.deleteMany({ owner: user._id }),
      DiseaseReport.deleteMany({ owner: user._id }),
      WeatherRiskAssessment.deleteMany({ owner: user._id }),
      Notification.deleteMany({ user: user._id }),
      ExpertReview.deleteMany({ farmer: user._id }),
      ChatSession.deleteMany({ owner: user._id }),
      UserPreferences.deleteMany({ user: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);

    return sendSuccess(res, {
      code: MESSAGE_CODES.ACCOUNT_DELETED,
      message: 'Account and all associated records were permanently deleted.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}
