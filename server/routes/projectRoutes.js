import { Router } from 'express';
import {
  getProject,
  updateProject,
  addProjectMember,
  removeProjectMember,
} from '../controllers/projectController.js';
import { listTasks, createTask } from '../controllers/taskController.js';
import { listMilestones, createMilestone } from '../controllers/milestoneController.js';
import { protect } from '../middleware/auth.js';
import { requireProjectAccess } from '../middleware/permissions.js';

const router = Router();

router.use(protect);

router.get('/:projectId', requireProjectAccess(), getProject);
router.put('/:projectId', requireProjectAccess({ allowedRoles: ['owner', 'manager'] }), updateProject);
router.patch('/:projectId', requireProjectAccess({ allowedRoles: ['owner', 'manager'] }), updateProject);

router.post(
  '/:projectId/members',
  requireProjectAccess({ allowedRoles: ['owner', 'manager'] }),
  addProjectMember
);
router.delete(
  '/:projectId/members/:userId',
  requireProjectAccess({ allowedRoles: ['owner', 'manager'] }),
  removeProjectMember
);

router.get('/:projectId/tasks', requireProjectAccess(), listTasks);
router.post('/:projectId/tasks', requireProjectAccess(), createTask);

router.get('/:projectId/milestones', requireProjectAccess(), listMilestones);
router.post(
  '/:projectId/milestones',
  requireProjectAccess({ allowedRoles: ['owner', 'manager'] }),
  createMilestone
);

export default router;
