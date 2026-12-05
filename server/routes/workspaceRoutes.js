import { Router } from 'express';
import {
  listWorkspaces,
  createWorkspace,
  joinWorkspace,
  getWorkspaceDetails,
  updateWorkspace,
  regenerateInviteCode,
  updateMemberRole,
  removeMember,
  getDashboard,
} from '../controllers/workspaceController.js';
import { listProjects, createProject } from '../controllers/projectController.js';
import { listTasks } from '../controllers/taskController.js';
import { listMilestones } from '../controllers/milestoneController.js';
import { listActivities } from '../controllers/activityController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceMember } from '../middleware/permissions.js';

const router = Router();

router.use(protect);

router.get('/', listWorkspaces);
router.post('/', createWorkspace);
router.post('/join', joinWorkspace);

router.get('/:workspaceId', requireWorkspaceMember(), getWorkspaceDetails);
router.put('/:workspaceId', requireWorkspaceMember(['owner']), updateWorkspace);
router.post('/:workspaceId/invite-code', requireWorkspaceMember(['owner']), regenerateInviteCode);
router.patch('/:workspaceId/members/:userId/role', requireWorkspaceMember(['owner']), updateMemberRole);
router.delete('/:workspaceId/members/:userId', requireWorkspaceMember(['owner']), removeMember);

router.get('/:workspaceId/dashboard', requireWorkspaceMember(), getDashboard);
router.get('/:workspaceId/projects', requireWorkspaceMember(), listProjects);
router.post('/:workspaceId/projects', requireWorkspaceMember(['owner', 'manager']), createProject);
router.get('/:workspaceId/tasks', requireWorkspaceMember(), listTasks);
router.get('/:workspaceId/milestones', requireWorkspaceMember(), listMilestones);
router.get('/:workspaceId/activities', requireWorkspaceMember(), listActivities);

export default router;
