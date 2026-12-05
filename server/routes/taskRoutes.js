import { Router } from 'express';
import {
  getTask,
  updateTask,
  deleteTask,
  addTaskAttachment,
  removeTaskAttachment,
  addComment,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/:taskId', getTask);
router.put('/:taskId', updateTask);
router.patch('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

router.post('/:taskId/attachments', addTaskAttachment);
router.delete('/:taskId/attachments/:attachmentId', removeTaskAttachment);
router.post('/:taskId/comments', addComment);

export default router;
