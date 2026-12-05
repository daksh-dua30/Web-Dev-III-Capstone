import Activity from '../models/Activity.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertObjectId } from '../middleware/validate.js';
import { getAccessibleProjectIds } from './workspaceController.js';

export const listActivities = asyncHandler(async (req, res) => {
  const { projectId, limit = 40 } = req.query;
  const accessibleIds = await getAccessibleProjectIds(
    req.workspace._id,
    req.user._id,
    req.workspaceMember.role
  );

  const filter = {
    workspaceId: req.workspace._id,
  };

  if (projectId && projectId !== 'all') {
    assertObjectId(projectId, 'projectId');
    filter.projectId = projectId;
  } else {
    filter.$or = [{ projectId: null }, { projectId: { $in: accessibleIds } }];
  }

  const activities = await Activity.find(filter)
    .populate('actorId', 'name email avatarColor')
    .populate('projectId', 'name key')
    .sort({ timestamp: -1 })
    .limit(Math.min(Number(limit) || 40, 100));

  res.json({ success: true, activities });
});
