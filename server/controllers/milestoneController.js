import Milestone from '../models/Milestone.js';
import Project from '../models/Project.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireFields, assertObjectId } from '../middleware/validate.js';
import { logActivity } from '../utils/activityLogger.js';
import { getAccessibleProjectIds } from './workspaceController.js';

export const listMilestones = asyncHandler(async (req, res) => {
  let projectIds;
  if (req.project) {
    projectIds = [req.project._id];
  } else {
    projectIds = await getAccessibleProjectIds(
      req.workspace._id,
      req.user._id,
      req.workspaceMember.role
    );
  }

  const milestones = await Milestone.find({ projectId: { $in: projectIds } })
    .populate('projectId', 'name key')
    .populate('createdBy', 'name avatarColor')
    .sort({ dueDate: 1 });

  res.json({ success: true, milestones });
});

export const createMilestone = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'dueDate']);
  const { title, description, dueDate, status } = req.body;

  const milestone = await Milestone.create({
    workspaceId: req.project.workspaceId,
    projectId: req.project._id,
    title: title.trim(),
    description: description?.trim() || '',
    dueDate,
    status: status || 'upcoming',
    createdBy: req.user._id,
  });

  await logActivity({
    workspaceId: req.project.workspaceId,
    projectId: req.project._id,
    actorId: req.user._id,
    action: 'milestone_created',
    entityType: 'milestone',
    entityId: milestone._id,
    summary: `created milestone "${milestone.title}" for ${req.project.key}`,
  });

  const populated = await Milestone.findById(milestone._id)
    .populate('projectId', 'name key')
    .populate('createdBy', 'name avatarColor');

  res.status(201).json({ success: true, milestone: populated });
});

export const updateMilestone = asyncHandler(async (req, res) => {
  assertObjectId(req.params.milestoneId, 'milestoneId');
  const milestone = await Milestone.findById(req.params.milestoneId);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found');
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId: milestone.workspaceId,
    userId: req.user._id,
  });

  if (!membership || !['owner', 'manager'].includes(membership.role)) {
    throw new ApiError(403, 'Only workspace owners and managers can update milestones');
  }

  const { title, description, dueDate, status } = req.body;
  if (title !== undefined) {
    if (!title.trim()) throw new ApiError(400, 'Milestone title cannot be empty');
    milestone.title = title.trim();
  }
  if (description !== undefined) milestone.description = description.trim();
  if (dueDate !== undefined) milestone.dueDate = dueDate;
  if (status !== undefined) {
    if (!['upcoming', 'in_progress', 'completed'].includes(status)) {
      throw new ApiError(400, 'Invalid milestone status');
    }
    milestone.status = status;
  }

  await milestone.save();

  const project = await Project.findById(milestone.projectId).select('name key');
  await logActivity({
    workspaceId: milestone.workspaceId,
    projectId: milestone.projectId,
    actorId: req.user._id,
    action: 'milestone_updated',
    entityType: 'milestone',
    entityId: milestone._id,
    summary: `updated milestone "${milestone.title}" (${milestone.status})`,
  });

  const populated = await Milestone.findById(milestone._id)
    .populate('projectId', 'name key')
    .populate('createdBy', 'name avatarColor');

  res.json({ success: true, milestone: populated, project });
});

export const deleteMilestone = asyncHandler(async (req, res) => {
  assertObjectId(req.params.milestoneId, 'milestoneId');
  const milestone = await Milestone.findById(req.params.milestoneId);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found');
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId: milestone.workspaceId,
    userId: req.user._id,
  });

  if (!membership || !['owner', 'manager'].includes(membership.role)) {
    throw new ApiError(403, 'Only workspace owners and managers can delete milestones');
  }

  await Milestone.deleteOne({ _id: milestone._id });

  res.json({ success: true, message: 'Milestone deleted' });
});
