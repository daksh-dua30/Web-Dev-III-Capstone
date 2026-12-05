import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireFields, assertObjectId } from '../middleware/validate.js';
import { logActivity, notifyUsers } from '../utils/activityLogger.js';
import { getAccessibleProjectIds } from './workspaceController.js';

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

async function loadTaskWithAccess(taskId, user) {
  assertObjectId(taskId, 'taskId');
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const [project, membership] = await Promise.all([
    Project.findById(task.projectId),
    WorkspaceMember.findOne({ workspaceId: task.workspaceId, userId: user._id }),
  ]);

  if (!project || !membership) {
    throw new ApiError(403, 'You do not have access to this task');
  }

  const isOwner = membership.role === 'owner';
  const isProjectOwner = project.ownerId.toString() === user._id.toString();

  if (!isOwner && !isProjectOwner) {
    const projectMember = await ProjectMember.findOne({
      projectId: project._id,
      userId: user._id,
    });
    if (!projectMember) {
      throw new ApiError(403, 'You are not assigned to this task’s project');
    }
  }

  return { task, project, membership };
}

function populateTaskQuery(query) {
  return query
    .populate('projectId', 'name key status')
    .populate('assigneeIds', 'name email jobTitle avatarColor')
    .populate('reporterId', 'name email avatarColor')
    .populate('attachments.addedBy', 'name avatarColor');
}

export const listTasks = asyncHandler(async (req, res) => {
  const { status, priority, assigneeId, projectId, assignedToMe, overdue, q } = req.query;

  let projectIds;
  if (req.project) {
    projectIds = [req.project._id];
  } else {
    projectIds = await getAccessibleProjectIds(
      req.workspace._id,
      req.user._id,
      req.workspaceMember.role
    );
    if (projectId) {
      assertObjectId(projectId, 'projectId');
      const allowed = projectIds.some((id) => id.toString() === projectId);
      if (!allowed) {
        throw new ApiError(403, 'You do not have access to that project');
      }
      projectIds = [projectId];
    }
  }

  const filter = {
    projectId: { $in: projectIds },
  };

  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (assigneeId && assigneeId !== 'all') {
    assertObjectId(assigneeId, 'assigneeId');
    filter.assigneeIds = assigneeId;
  }
  if (assignedToMe === 'true') {
    filter.assigneeIds = req.user._id;
  }
  if (overdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.status = { $ne: 'done' };
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { labels: regex }];
  }

  const tasks = await populateTaskQuery(
    Task.find(filter).sort({ position: 1, dueDate: 1, updatedAt: -1 })
  );

  const taskIds = tasks.map((t) => t._id);
  const commentCounts = await Comment.aggregate([
    { $match: { taskId: { $in: taskIds } } },
    { $group: { _id: '$taskId', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(commentCounts.map((c) => [c._id.toString(), c.count]));

  res.json({
    success: true,
    tasks: tasks.map((t) => ({
      ...t.toObject(),
      commentCount: countMap[t._id.toString()] || 0,
    })),
  });
});

export const createTask = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title']);
  const { title, description, assigneeIds, priority, status, dueDate, labels, attachments } =
    req.body;

  let validAssignees = [];
  if (Array.isArray(assigneeIds) && assigneeIds.length > 0) {
    const members = await WorkspaceMember.find({
      workspaceId: req.project.workspaceId,
      userId: { $in: assigneeIds },
    }).select('userId');
    validAssignees = members.map((m) => m.userId);
  }

  const cleanAttachments = Array.isArray(attachments)
    ? attachments
        .filter((a) => a?.label?.trim() && a?.url?.trim())
        .map((a) => ({
          label: a.label.trim(),
          url: a.url.trim(),
          addedBy: req.user._id,
          addedAt: new Date(),
        }))
    : [];

  const cleanLabels = Array.isArray(labels)
    ? [...new Set(labels.map((l) => l.trim()).filter(Boolean))].slice(0, 8)
    : [];

  const task = await Task.create({
    workspaceId: req.project.workspaceId,
    projectId: req.project._id,
    title: title.trim(),
    description: description?.trim() || '',
    assigneeIds: validAssignees,
    reporterId: req.user._id,
    priority: priority || 'medium',
    status: status || 'todo',
    dueDate: dueDate || null,
    labels: cleanLabels,
    attachments: cleanAttachments,
  });

  await Promise.all([
    logActivity({
      workspaceId: req.project.workspaceId,
      projectId: req.project._id,
      actorId: req.user._id,
      action: 'task_created',
      entityType: 'task',
      entityId: task._id,
      summary: `created task "${task.title}" in ${req.project.key}`,
    }),
    notifyUsers({
      workspaceId: req.project.workspaceId,
      recipientIds: validAssignees,
      actorId: req.user._id,
      type: 'task_assigned',
      entityType: 'task',
      entityId: task._id,
      projectId: req.project._id,
      message: `${req.user.name} assigned you to "${task.title}".`,
    }),
  ]);

  const populated = await populateTaskQuery(Task.findById(task._id));
  res.status(201).json({ success: true, task: populated });
});

export const getTask = asyncHandler(async (req, res) => {
  const { task, project, membership } = await loadTaskWithAccess(req.params.taskId, req.user);

  const [populatedTask, comments, projectMembers] = await Promise.all([
    populateTaskQuery(Task.findById(task._id)),
    Comment.find({ taskId: task._id })
      .populate('userId', 'name email jobTitle avatarColor')
      .populate('mentions', 'name email')
      .sort({ createdAt: 1 }),
    ProjectMember.find({ projectId: project._id }).populate(
      'userId',
      'name email jobTitle avatarColor'
    ),
  ]);

  res.json({
    success: true,
    task: populatedTask,
    comments,
    project,
    myRole: membership.role,
    projectMembers: projectMembers.map((pm) => pm.userId).filter(Boolean),
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { task, project, membership } = await loadTaskWithAccess(req.params.taskId, req.user);
  const { title, description, assigneeIds, priority, status, dueDate, labels } = req.body;

  const isPrivileged = ['owner', 'manager'].includes(membership.role);
  const isReporter = task.reporterId.toString() === req.user._id.toString();
  const isAssignee = task.assigneeIds.some((id) => id.toString() === req.user._id.toString());

  if (!isPrivileged && !isReporter) {
    // Team members who aren't the reporter can still update task status if assigned or in project
    const onlyStatusOrDescription =
      title === undefined &&
      assigneeIds === undefined &&
      priority === undefined &&
      dueDate === undefined &&
      labels === undefined;

    if (!onlyStatusOrDescription && !isAssignee) {
      throw new ApiError(
        403,
        'Only owners, project managers, or the task creator can modify task metadata'
      );
    }
  }

  const prevStatus = task.status;
  const prevAssigneeSet = new Set(task.assigneeIds.map((id) => id.toString()));

  if (title !== undefined) {
    if (!title.trim()) throw new ApiError(400, 'Task title cannot be empty');
    task.title = title.trim();
  }
  if (description !== undefined) task.description = description.trim();
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (Array.isArray(labels)) {
    task.labels = [...new Set(labels.map((l) => l.trim()).filter(Boolean))].slice(0, 8);
  }

  let newlyAssigned = [];
  if (Array.isArray(assigneeIds)) {
    const members = await WorkspaceMember.find({
      workspaceId: project.workspaceId,
      userId: { $in: assigneeIds },
    }).select('userId');
    task.assigneeIds = members.map((m) => m.userId);
    newlyAssigned = task.assigneeIds.filter((id) => !prevAssigneeSet.has(id.toString()));
  }

  await task.save();

  const tasksToRun = [];

  if (status && status !== prevStatus) {
    tasksToRun.push(
      logActivity({
        workspaceId: project.workspaceId,
        projectId: project._id,
        actorId: req.user._id,
        action: 'task_status_changed',
        entityType: 'task',
        entityId: task._id,
        summary: `moved "${task.title}" from ${STATUS_LABELS[prevStatus]} to ${STATUS_LABELS[status]}`,
      }),
      notifyUsers({
        workspaceId: project.workspaceId,
        recipientIds: [task.reporterId, ...task.assigneeIds],
        actorId: req.user._id,
        type: 'task_status',
        entityType: 'task',
        entityId: task._id,
        projectId: project._id,
        message: `${req.user.name} moved "${task.title}" to ${STATUS_LABELS[status]}.`,
      })
    );
  } else {
    tasksToRun.push(
      logActivity({
        workspaceId: project.workspaceId,
        projectId: project._id,
        actorId: req.user._id,
        action: 'task_updated',
        entityType: 'task',
        entityId: task._id,
        summary: `updated task "${task.title}"`,
      })
    );
  }

  if (newlyAssigned.length > 0) {
    tasksToRun.push(
      notifyUsers({
        workspaceId: project.workspaceId,
        recipientIds: newlyAssigned,
        actorId: req.user._id,
        type: 'task_assigned',
        entityType: 'task',
        entityId: task._id,
        projectId: project._id,
        message: `${req.user.name} assigned you to "${task.title}".`,
      })
    );
  }

  await Promise.all(tasksToRun);

  const populated = await populateTaskQuery(Task.findById(task._id));
  res.json({ success: true, task: populated });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { task, project, membership } = await loadTaskWithAccess(req.params.taskId, req.user);

  const isPrivileged = ['owner', 'manager'].includes(membership.role);
  const isReporter = task.reporterId.toString() === req.user._id.toString();

  if (!isPrivileged && !isReporter) {
    throw new ApiError(403, 'Only owners, managers, or the task creator can delete this task');
  }

  await Promise.all([
    Comment.deleteMany({ taskId: task._id }),
    Task.deleteOne({ _id: task._id }),
    logActivity({
      workspaceId: project.workspaceId,
      projectId: project._id,
      actorId: req.user._id,
      action: 'task_deleted',
      entityType: 'task',
      entityId: task._id,
      summary: `deleted task "${task.title}"`,
    }),
  ]);

  res.json({ success: true, message: 'Task deleted' });
});

export const addTaskAttachment = asyncHandler(async (req, res) => {
  const { task, project } = await loadTaskWithAccess(req.params.taskId, req.user);
  requireFields(req.body, ['label', 'url']);

  const { label, url } = req.body;
  if (!/^https?:\/\/.+/i.test(url.trim())) {
    throw new ApiError(400, 'Attachment URL must start with http:// or https://');
  }

  task.attachments.push({
    label: label.trim(),
    url: url.trim(),
    addedBy: req.user._id,
    addedAt: new Date(),
  });
  await task.save();

  await logActivity({
    workspaceId: project.workspaceId,
    projectId: project._id,
    actorId: req.user._id,
    action: 'attachment_added',
    entityType: 'task',
    entityId: task._id,
    summary: `attached "${label.trim()}" to "${task.title}"`,
  });

  const populated = await populateTaskQuery(Task.findById(task._id));
  res.status(201).json({ success: true, task: populated });
});

export const removeTaskAttachment = asyncHandler(async (req, res) => {
  const { task, membership } = await loadTaskWithAccess(req.params.taskId, req.user);
  const { attachmentId } = req.params;
  assertObjectId(attachmentId, 'attachmentId');

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found');
  }

  const isPrivileged = ['owner', 'manager'].includes(membership.role);
  const isAuthor = attachment.addedBy.toString() === req.user._id.toString();
  if (!isPrivileged && !isAuthor) {
    throw new ApiError(403, 'You cannot remove another member’s attachment');
  }

  attachment.deleteOne();
  await task.save();

  const populated = await populateTaskQuery(Task.findById(task._id));
  res.json({ success: true, task: populated });
});

export const addComment = asyncHandler(async (req, res) => {
  const { task, project } = await loadTaskWithAccess(req.params.taskId, req.user);
  requireFields(req.body, ['body']);

  const { body, mentions } = req.body;
  const mentionIds = Array.isArray(mentions) ? mentions : [];

  const comment = await Comment.create({
    taskId: task._id,
    projectId: project._id,
    userId: req.user._id,
    body: body.trim(),
    mentions: mentionIds,
  });

  const recipients = [task.reporterId, ...task.assigneeIds];

  await Promise.all([
    logActivity({
      workspaceId: project.workspaceId,
      projectId: project._id,
      actorId: req.user._id,
      action: 'comment_added',
      entityType: 'comment',
      entityId: comment._id,
      summary: `commented on "${task.title}"`,
    }),
    notifyUsers({
      workspaceId: project.workspaceId,
      recipientIds: recipients,
      actorId: req.user._id,
      type: 'comment_added',
      entityType: 'task',
      entityId: task._id,
      projectId: project._id,
      message: `${req.user.name} commented on "${task.title}".`,
    }),
    mentionIds.length > 0
      ? notifyUsers({
          workspaceId: project.workspaceId,
          recipientIds: mentionIds,
          actorId: req.user._id,
          type: 'mention',
          entityType: 'task',
          entityId: task._id,
          projectId: project._id,
          message: `${req.user.name} mentioned you in a comment on "${task.title}".`,
        })
      : Promise.resolve(),
  ]);

  const populated = await Comment.findById(comment._id)
    .populate('userId', 'name email jobTitle avatarColor')
    .populate('mentions', 'name email');

  res.status(201).json({ success: true, comment: populated });
});
