import { Notification } from '../models/Notification.js';
import { isDatabaseConnected } from '../config/db.js';

export async function createUserNotification({
  userId,
  type,
  messageCode,
  params = {},
  severity = 'info',
  relatedScanId = null,
}) {
  if (!isDatabaseConnected() || !userId) return null;
  return Notification.create({
    user: userId,
    type,
    messageCode,
    params,
    severity,
    relatedScan: relatedScanId,
  });
}
