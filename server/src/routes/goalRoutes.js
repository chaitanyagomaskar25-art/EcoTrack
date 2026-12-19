import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from '../controllers/goalController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listGoals);
router.post('/', verifyCsrf, createGoal);
router.patch('/:id', verifyCsrf, updateGoal);
router.delete('/:id', verifyCsrf, deleteGoal);

export default router;
