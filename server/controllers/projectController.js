import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import Task from '../models/Task.js';
import Milestone from '../models/Milestone.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireFields, assertObjectId } from '../middleware/validate.js';
import { logActivity, notifyUsers } from '../utils/activityLogger.js';
import { getAccessibleProjectIds } from './workspaceController.js';

export const listProjects = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const accessibleIds = await getAccessibleProjectIds(
    req.workspace._id,
    req.user._id,
    req.workspaceMember.role
  );

  const filter = {
    workspaceId: req.workspace._id,
    _id: { $in: accessibleIds },
  };

  if (status && status !== 'all') {
    filter.status = status;
  } else if (!status) {
    filter.status = { $ne: 'archived' };
  }

  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ name: regex }, { key: regex }, { description: regex }];
  }

  const projects = await Project.find(filter)
    .populate('ownerId', 'name email avatarColor')
    .sort({ updatedAt: -1 });

  const projectIds = projects.map((p) => p._id);
  const [taskAgg, memberAgg] = await Promise.all([
    Task.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      {
        $group: {
          _id: '$projectId',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
    ]),
    ProjectMember.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
  ]);

  const taskMap = Object.fromEntries(taskAgg.map((t) => [t._id.toString(), t]));
  const memberMap = Object.fromEntries(memberAgg.map((m) => [m._id.toString(), m.count]));

  const enriched = projects.map((p) => {
    const stats = taskMap[p._id.toString()] || { total: 0, done: 0 };
    return {
      ...p.toObject(),
      taskStats: {
        total: stats.total,
        done: stats.done,
        progress: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0,
      },
      memberCount: memberMap[p._id.toString()] || 1,
    };
  });

  res.json({ success: true, projects: enriched });
});

export const createProject = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'key']);
  const { name, key, description, startDate, endDate, status, memberIds } = req.body;

  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    throw new ApiError(400, 'End date cannot be earlier than start date');
  }

  const normalizedKey = key.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (normalizedKey.length < 2) {
    throw new ApiError(400, 'Project key must contain at least 2 alphanumeric characters');
  }

  const duplicate = await Project.findOne({
    workspaceId: req.workspace._id,
    key: normalizedKey,
  });
  if (duplicate) {
    throw new ApiError(409, `Project key "${normalizedKey}" already exists in this workspace`);
  }

  const project = await Project.create({
    workspaceId: req.workspace._id,
    name: name.trim(),
    key: normalizedKey,
    description: description?.trim() || '',
    ownerId: req.user._id,
    startDate: startDate || null,
    endDate: endDate || null,
    status: status || 'active',
  });

  const validMemberIds = new Set([req.user._id.toString()]);
  if (Array.isArray(memberIds) && memberIds.length > 0) {
    const workspaceMembers = await WorkspaceMember.find({
      workspaceId: req.workspace._id,
      userId: { $in: memberIds },
    }).select('userId');
    workspaceMembers.forEach((m) => validMemberIds.add(m.userId.toString()));
  }

  await ProjectMember.insertMany(
    Array.from(validMemberIds).map((uid) => ({
      projectId: project._id,
      userId: uid,
      addedBy: req.user._id,
    }))
  );

  await Promise.all([
    logActivity({
      workspaceId: req.workspace._id,
      projectId: project._id,
      actorId: req.user._id,
      action: 'project_created',
      entityType: 'project',
      entityId: project._id,
      summary: `created project "${project.name}" (${project.key})`,
    }),
    notifyUsers({
      workspaceId: req.workspace._id,
      recipientIds: Array.from(validMemberIds),
      actorId: req.user._id,
      type: 'project_added',
      entityType: 'project',
      entityId: project._id,
      projectId: project._id,
      message: `You were added to project "${project.name}".`,
    }),
  ]);

  const populated = await Project.findById(project._id).populate(
    'ownerId',
    'name email avatarColor'
  );

  res.status(201).json({ success: true, project: populated });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.project._id).populate(
    'ownerId',
    'name email jobTitle avatarColor'
  );

  const [members, tasks, milestones] = await Promise.all([
    ProjectMember.find({ projectId: project._id })
      .populate('userId', 'name email jobTitle avatarColor')
      .sort({ addedAt: 1 }),
    Task.find({ projectId: project._id }).select('status priority dueDate'),
    Milestone.find({ projectId: project._id })
      .populate('createdBy', 'name')
      .sort({ dueDate: 1 }),
  ]);

  const workspaceMembers = await WorkspaceMember.find({
    workspaceId: project.workspaceId,
    userId: { $in: members.map((m) => m.userId?._id).filter(Boolean) },
  }).select('userId role');

  const roleMap = Object.fromEntries(
    workspaceMembers.map((wm) => [wm.userId.toString(), wm.role])
  );

  const statusCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
  tasks.forEach((t) => {
    statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
  });

  res.json({
    success: true,
    project,
    myRole: req.workspaceMember.role,
    members: members
      .filter((m) => m.userId)
      .map((m) => ({
        _id: m._id,
        user: m.userId,
        workspaceRole: roleMap[m.userId._id.toString()] || 'member',
        addedAt: m.addedAt,
      })),
    taskStats: {
      total: tasks.length,
      ...statusCounts,
      progress: tasks.length > 0 ? Math.round((statusCounts.done / tasks.length) * 100) : 0,
    },
    milestones,
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const { name, description, startDate, endDate, status } = req.body;

  if (name !== undefined && !name.trim()) {
    throw new ApiError(400, 'Project name cannot be empty');
  }

  const nextStart = startDate !== undefined ? startDate : req.project.startDate;
  const nextEnd = endDate !== undefined ? endDate : req.project.endDate;
  if (nextStart && nextEnd && new Date(nextEnd) < new Date(nextStart)) {
    throw new ApiError(400, 'End date cannot be earlier than start date');
  }

  if (
    status &&
    !['active', 'on_hold', 'completed', 'archived'].includes(status)
  ) {
    throw new ApiError(400, 'Invalid project status');
  }

  if (name !== undefined) req.project.name = name.trim();
  if (description !== undefined) req.project.description = description.trim();
  if (startDate !== undefined) req.project.startDate = startDate || null;
  if (endDate !== undefined) req.project.endDate = endDate || null;
  if (status !== undefined) req.project.status = status;

  await req.project.save();

  await logActivity({
    workspaceId: req.project.workspaceId,
    projectId: req.project._id,
    actorId: req.user._id,
    action: status === 'archived' ? 'project_archived' : 'project_updated',
    entityType: 'project',
    entityId: req.project._id,
    summary:
      status === 'archived'
        ? `archived project "${req.project.name}"`
        : `updated project "${req.project.name}"`,
  });

  const populated = await Project.findById(req.project._id).populate(
    'ownerId',
    'name email avatarColor'
  );

  res.json({ success: true, project: populated });
});

export const addProjectMember = asyncHandler(async (req, res) => {
  requireFields(req.body, ['userId']);
  const { userId } = req.body;
  assertObjectId(userId, 'userId');

  const workspaceMember = await WorkspaceMember.findOne({
    workspaceId: req.project.workspaceId,
    userId,
  }).populate('userId', 'name email jobTitle avatarColor');

  if (!workspaceMember) {
    throw new ApiError(400, 'User must be a member of the workspace first');
  }

  const existing = await ProjectMember.findOne({
    projectId: req.project._id,
    userId,
  });
  if (existing) {
    throw new ApiError(409, 'User is already a member of this project');
  }

  const member = await ProjectMember.create({
    projectId: req.project._id,
    userId,
    addedBy: req.user._id,
  });

  await Promise.all([
    logActivity({
      workspaceId: req.project.workspaceId,
      projectId: req.project._id,
      actorId: req.user._id,
      action: 'project_member_added',
      entityType: 'member',
      entityId: userId,
      summary: `added ${workspaceMember.userId.name} to "${req.project.name}"`,
    }),
    notifyUsers({
      workspaceId: req.project.workspaceId,
      recipientIds: [userId],
      actorId: req.user._id,
      type: 'project_added',
      entityType: 'project',
      entityId: req.project._id,
      projectId: req.project._id,
      message: `You were added to project "${req.project.name}".`,
    }),
  ]);

  res.status(201).json({
    success: true,
    member: {
      _id: member._id,
      user: workspaceMember.userId,
      workspaceRole: workspaceMember.role,
      addedAt: member.addedAt,
    },
  });
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  assertObjectId(userId, 'userId');

  if (req.project.ownerId.toString() === userId) {
    throw new ApiError(400, 'Cannot remove the project owner from the project');
  }

  const deleted = await ProjectMember.findOneAndDelete({
    projectId: req.project._id,
    userId,
  });

  if (!deleted) {
    throw new ApiError(404, 'Project member not found');
  }

  await logActivity({
    workspaceId: req.project.workspaceId,
    projectId: req.project._id,
    actorId: req.user._id,
    action: 'project_member_removed',
    entityType: 'member',
    entityId: userId,
    summary: `removed a member from "${req.project.name}"`,
  });

  res.json({ success: true, message: 'Member removed from project' });
});
