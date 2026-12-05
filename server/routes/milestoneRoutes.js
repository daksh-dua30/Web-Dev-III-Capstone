import { Router } from 'express';
import { updateMilestone, deleteMilestone } from '../controllers/milestoneController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.put('/:milestoneId', updateMilestone);
router.patch('/:milestoneId', updateMilestone);
router.delete('/:milestoneId', deleteMilestone);

export default router;
