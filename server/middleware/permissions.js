import mongoose from 'mongoose';
import Workspace from '../models/Workspace.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function resolveWorkspaceId(req) {
  return (
    req.params.workspaceId ||
    req.headers['x-workspace-id'] ||
    req.body?.workspaceId ||
    req.query?.workspaceId
  );
}

export function requireWorkspaceMember(allowedRoles = []) {
  return asyncHandler(async (req, res, next) => {
    const workspaceId = resolveWorkspaceId(req);
    if (!workspaceId || !mongoose.Types.ObjectId.isValid(workspaceId)) {
      throw new ApiError(400, 'Valid workspaceId is required');
    }

    const [workspace, membership] = await Promise.all([
      Workspace.findById(workspaceId),
      WorkspaceMember.findOne({ workspaceId, userId: req.user._id }),
    ]);

    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }
    if (!membership) {
      throw new ApiError(403, 'You do not have access to this workspace');
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new ApiError(403, 'Insufficient workspace permissions for this action');
    }

    req.workspace = workspace;
    req.workspaceMember = membership;
    next();
  });
}

export function requireProjectAccess(options = {}) {
  const { allowedRoles = [] } = options;

  return asyncHandler(async (req, res, next) => {
    const projectId = req.params.projectId || req.body?.projectId;
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      throw new ApiError(400, 'Valid projectId is required');
    }

    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const membership = await WorkspaceMember.findOne({
      workspaceId: project.workspaceId,
      userId: req.user._id,
    });

    if (!membership) {
      throw new ApiError(403, 'You do not have access to this workspace');
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new ApiError(403, 'Insufficient permissions for this project action');
    }

    const isOwner = membership.role === 'owner';
    const isProjectOwner = project.ownerId.toString() === req.user._id.toString();

    if (!isOwner && !isProjectOwner) {
      const projectMembership = await ProjectMember.findOne({
        projectId: project._id,
        userId: req.user._id,
      });
      if (!projectMembership) {
        throw new ApiError(403, 'You are not assigned to this project');
      }
      req.projectMember = projectMembership;
    }

    req.project = project;
    req.workspaceMember = membership;
    next();
  });
}
