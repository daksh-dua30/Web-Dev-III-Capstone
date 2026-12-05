import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

export async function logActivity({
  workspaceId,
  projectId = null,
  actorId,
  action,
  entityType,
  entityId,
  summary,
}) {
  return Activity.create({
    workspaceId,
    projectId,
    actorId,
    action,
    entityType,
    entityId,
    summary,
  });
}

export async function notifyUsers({
  workspaceId,
  recipientIds,
  actorId,
  type,
  entityType,
  entityId,
  projectId = null,
  message,
}) {
  const uniqueRecipients = [
    ...new Set(
      (recipientIds || [])
        .map((id) => id?.toString())
        .filter((id) => id && id !== actorId?.toString())
    ),
  ];

  if (uniqueRecipients.length === 0) return [];

  const docs = uniqueRecipients.map((recipientId) => ({
    workspaceId,
    recipientId,
    actorId,
    type,
    entityType,
    entityId,
    projectId,
    message,
  }));

  return Notification.insertMany(docs);
}
