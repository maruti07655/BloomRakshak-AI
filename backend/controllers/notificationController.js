import { Notification } from '../models/Notification.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function listNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });

    return sendSuccess(res, {
      code: 'OK',
      message: 'Notifications retrieved.',
      data: { notifications, unreadCount },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { read: true } },
      { new: true }
    );
    if (!updated) {
      throw new AppError('Notification not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }
    return sendSuccess(res, {
      code: MESSAGE_CODES.NOTIFICATION_UPDATED,
      message: 'Notification marked as read.',
      data: { notification: updated },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
    return sendSuccess(res, {
      code: MESSAGE_CODES.NOTIFICATION_UPDATED,
      message: 'All notifications marked as read.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}
