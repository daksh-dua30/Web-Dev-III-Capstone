import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertObjectId } from '../middleware/validate.js';
import { resolveWorkspaceId } from '../middleware/permissions.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const workspaceId = resolveWorkspaceId(req);
  const { unreadOnly } = req.query;

  const filter = { recipientId: req.user._id };
  if (workspaceId) {
    assertObjectId(workspaceId, 'workspaceId');
    filter.workspaceId = workspaceId;
  }
  if (unreadOnly === 'true') {
    filter.readAt = null;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('actorId', 'name avatarColor')
      .populate('projectId', 'name key')
      .sort({ createdAt: -1 })
      .limit(60),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);

  res.json({ success: true, notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.notificationId, 'notificationId');

  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.notificationId, recipientId: req.user._id },
    { readAt: new Date() },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  res.json({ success: true, notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const workspaceId = resolveWorkspaceId(req);
  const filter = { recipientId: req.user._id, readAt: null };
  if (workspaceId) {
    assertObjectId(workspaceId, 'workspaceId');
    filter.workspaceId = workspaceId;
  }

  await Notification.updateMany(filter, { readAt: new Date() });

  res.json({ success: true, message: 'All notifications marked as read' });
});
