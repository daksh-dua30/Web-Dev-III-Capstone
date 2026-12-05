import crypto from 'crypto';
import Workspace from '../models/Workspace.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Task from '../models/Task.js';
import Milestone from '../models/Milestone.js';
import Activity from '../models/Activity.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireFields, assertObjectId } from '../middleware/validate.js';
import { logActivity, notifyUsers } from '../utils/activityLogger.js';

function createSlug(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'workspace'}-${suffix}`;
}

function createInviteCode() {
  return `CAD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function getAccessibleProjectIds(workspaceId, userId, role) {
  if (role === 'owner') {
    const projects = await Project.find({ workspaceId }).select('_id');
    return projects.map((p) => p._id);
  }
  const [owned, memberships] = await Promise.all([
    Project.find({ workspaceId, ownerId: userId }).select('_id'),
    ProjectMember.find({ userId }).select('projectId'),
  ]);
  const memberProjectIds = memberships.map((m) => m.projectId);
  const workspaceProjects = await Project.find({
    workspaceId,
    $or: [{ ownerId: userId }, { _id: { $in: memberProjectIds } }],
  }).select('_id');
  const unique = new Set([
    ...owned.map((p) => p._id.toString()),
    ...workspaceProjects.map((p) => p._id.toString()),
  ]);
  return Array.from(unique);
}

export const listWorkspaces = asyncHandler(async (req, res) => {
  const memberships = await WorkspaceMember.find({ userId: req.user._id })
    .populate('workspaceId')
    .sort({ joinedAt: 1 });

  const results = await Promise.all(
    memberships
      .filter((m) => m.workspaceId)
      .map(async (m) => {
        const memberCount = await WorkspaceMember.countDocuments({
          workspaceId: m.workspaceId._id,
        });
        return {
          workspace: m.workspaceId,
          role: m.role,
          memberCount,
          joinedAt: m.joinedAt,
        };
      })
  );

  res.json({ success: true, workspaces: results });
});

export const createWorkspace = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const { name, description } = req.body;

  const workspace = await Workspace.create({
    name: name.trim(),
    slug: createSlug(name),
    description: description?.trim() || '',
    ownerId: req.user._id,
    inviteCode: createInviteCode(),
  });

  await WorkspaceMember.create({
    workspaceId: workspace._id,
    userId: req.user._id,
    role: 'owner',
  });

  await logActivity({
    workspaceId: workspace._id,
    actorId: req.user._id,
    action: 'workspace_created',
    entityType: 'workspace',
    entityId: workspace._id,
    summary: `created workspace "${workspace.name}"`,
  });

  res.status(201).json({
    success: true,
    workspace,
    role: 'owner',
  });
});

export const joinWorkspace = asyncHandler(async (req, res) => {
  requireFields(req.body, ['inviteCode']);
  const code = req.body.inviteCode.trim().toUpperCase();

  const workspace = await Workspace.findOne({ inviteCode: code });
  if (!workspace) {
    throw new ApiError(404, 'No workspace found with that invite code');
  }

  const existing = await WorkspaceMember.findOne({
    workspaceId: workspace._id,
    userId: req.user._id,
  });
  if (existing) {
    throw new ApiError(409, 'You are already a member of this workspace');
  }

  await WorkspaceMember.create({
    workspaceId: workspace._id,
    userId: req.user._id,
    role: 'member',
  });

  await logActivity({
    workspaceId: workspace._id,
    actorId: req.user._id,
    action: 'member_joined',
    entityType: 'member',
    entityId: req.user._id,
    summary: `joined workspace "${workspace.name}"`,
  });

  res.status(201).json({
    success: true,
    workspace,
    role: 'member',
  });
});

export const getWorkspaceDetails = asyncHandler(async (req, res) => {
  const members = await WorkspaceMember.find({ workspaceId: req.workspace._id })
    .populate('userId', 'name email jobTitle avatarColor createdAt')
    .sort({ joinedAt: 1 });

  res.json({
    success: true,
    workspace: req.workspace,
    myRole: req.workspaceMember.role,
    members: members.map((m) => ({
      _id: m._id,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.userId,
    })),
  });
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const { name, description } = req.body;

  req.workspace.name = name.trim();
  if (description !== undefined) {
    req.workspace.description = description.trim();
  }
  await req.workspace.save();

  await logActivity({
    workspaceId: req.workspace._id,
    actorId: req.user._id,
    action: 'workspace_updated',
    entityType: 'workspace',
    entityId: req.workspace._id,
    summary: `updated workspace settings for "${req.workspace.name}"`,
  });

  res.json({
    success: true,
    workspace: req.workspace,
  });
});

export const regenerateInviteCode = asyncHandler(async (req, res) => {
  req.workspace.inviteCode = createInviteCode();
  await req.workspace.save();

  res.json({
    success: true,
    inviteCode: req.workspace.inviteCode,
    workspace: req.workspace,
  });
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  assertObjectId(userId, 'userId');
  requireFields(req.body, ['role']);

  const { role } = req.body;
  if (!['owner', 'manager', 'member'].includes(role)) {
    throw new ApiError(400, 'Role must be owner, manager, or member');
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId: req.workspace._id,
    userId,
  }).populate('userId', 'name email');

  if (!membership) {
    throw new ApiError(404, 'Member not found in this workspace');
  }

  if (membership.role === 'owner' && role !== 'owner') {
    const ownerCount = await WorkspaceMember.countDocuments({
      workspaceId: req.workspace._id,
      role: 'owner',
    });
    if (ownerCount <= 1) {
      throw new ApiError(400, 'Workspace must retain at least one owner');
    }
  }

  membership.role = role;
  await membership.save();

  await Promise.all([
    logActivity({
      workspaceId: req.workspace._id,
      actorId: req.user._id,
      action: 'member_role_updated',
      entityType: 'member',
      entityId: membership.userId._id,
      summary: `changed ${membership.userId.name}'s role to ${role}`,
    }),
    notifyUsers({
      workspaceId: req.workspace._id,
      recipientIds: [membership.userId._id],
      actorId: req.user._id,
      type: 'role_changed',
      entityType: 'workspace',
      entityId: req.workspace._id,
      message: `Your role in ${req.workspace.name} was updated to ${role}.`,
    }),
  ]);

  res.json({
    success: true,
    member: {
      _id: membership._id,
      role: membership.role,
      joinedAt: membership.joinedAt,
      user: membership.userId,
    },
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  assertObjectId(userId, 'userId');

  if (userId === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot remove yourself from the workspace');
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId: req.workspace._id,
    userId,
  }).populate('userId', 'name');

  if (!membership) {
    throw new ApiError(404, 'Member not found in this workspace');
  }

  if (membership.role === 'owner') {
    const ownerCount = await WorkspaceMember.countDocuments({
      workspaceId: req.workspace._id,
      role: 'owner',
    });
    if (ownerCount <= 1) {
      throw new ApiError(400, 'Cannot remove the sole owner of the workspace');
    }
  }

  const workspaceProjectIds = await Project.find({ workspaceId: req.workspace._id }).distinct('_id');

  await Promise.all([
    WorkspaceMember.deleteOne({ _id: membership._id }),
    ProjectMember.deleteMany({ projectId: { $in: workspaceProjectIds }, userId }),
    logActivity({
      workspaceId: req.workspace._id,
      actorId: req.user._id,
      action: 'member_removed',
      entityType: 'member',
      entityId: userId,
      summary: `removed ${membership.userId?.name || 'a member'} from the workspace`,
    }),
  ]);

  res.json({
    success: true,
    message: 'Member removed from workspace',
  });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const workspaceId = req.workspace._id;
  const projectIds = await getAccessibleProjectIds(
    workspaceId,
    req.user._id,
    req.workspaceMember.role
  );

  const now = new Date();
  const [projects, tasks, upcomingMilestones, recentActivity, memberCount] = await Promise.all([
    Project.find({ _id: { $in: projectIds }, status: { $ne: 'archived' } })
      .populate('ownerId', 'name email avatarColor')
      .sort({ updatedAt: -1 }),
    Task.find({ projectId: { $in: projectIds } })
      .populate('projectId', 'name key')
      .populate('assigneeIds', 'name email avatarColor')
      .sort({ dueDate: 1, updatedAt: -1 }),
    Milestone.find({
      projectId: { $in: projectIds },
      status: { $ne: 'completed' },
    })
      .populate('projectId', 'name key')
      .sort({ dueDate: 1 })
      .limit(5),
    Activity.find({
      workspaceId,
      $or: [{ projectId: null }, { projectId: { $in: projectIds } }],
    })
      .populate('actorId', 'name avatarColor')
      .populate('projectId', 'name key')
      .sort({ timestamp: -1 })
      .limit(10),
    WorkspaceMember.countDocuments({ workspaceId }),
  ]);

  const statusCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
  const projectTaskStats = {};
  const assignedToMe = [];
  const overdueTasks = [];

  for (const task of tasks) {
    statusCounts[task.status] = (statusCounts[task.status] || 0) + 1;

    const pid = task.projectId?._id?.toString();
    if (pid) {
      if (!projectTaskStats[pid]) {
        projectTaskStats[pid] = { total: 0, done: 0 };
      }
      projectTaskStats[pid].total += 1;
      if (task.status === 'done') projectTaskStats[pid].done += 1;
    }

    const isAssigned = task.assigneeIds.some(
      (u) => u._id.toString() === req.user._id.toString()
    );
    if (isAssigned && task.status !== 'done') {
      assignedToMe.push(task);
    }

    if (task.dueDate && new Date(task.dueDate) < now && task.status !== 'done') {
      overdueTasks.push(task);
    }
  }

  const projectProgress = projects.map((p) => {
    const stats = projectTaskStats[p._id.toString()] || { total: 0, done: 0 };
    const percent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
    return {
      _id: p._id,
      name: p.name,
      key: p.key,
      status: p.status,
      endDate: p.endDate,
      totalTasks: stats.total,
      doneTasks: stats.done,
      percent,
    };
  });

  res.json({
    success: true,
    metrics: {
      activeProjects: projects.filter((p) => p.status === 'active').length,
      totalProjects: projects.length,
      totalTasks: tasks.length,
      completedTasks: statusCounts.done,
      overdueCount: overdueTasks.length,
      assignedToMeCount: assignedToMe.length,
      memberCount,
      statusCounts,
    },
    projectProgress,
    assignedToMe: assignedToMe.slice(0, 8),
    overdueTasks: overdueTasks.slice(0, 8),
    upcomingMilestones,
    recentActivity,
  });
});
