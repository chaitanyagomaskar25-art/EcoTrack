import { Router } from 'express';
import {
  createActivity,
  deleteActivity,
  getActivity,
  listActivities,
  updateActivity,
} from '../controllers/activityController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listActivities);
router.post('/', verifyCsrf, createActivity);
router.get('/:id', getActivity);
router.patch('/:id', verifyCsrf, updateActivity);
router.delete('/:id', verifyCsrf, deleteActivity);

export default router;
