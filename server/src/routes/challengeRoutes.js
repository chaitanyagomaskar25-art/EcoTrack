import { Router } from 'express';
import {
  createCustomChallenge,
  joinChallenge,
  listChallenges,
  logChallengeProgress,
} from '../controllers/challengeController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listChallenges);
router.post('/', verifyCsrf, createCustomChallenge);
router.post('/:id/join', verifyCsrf, joinChallenge);
router.post('/:id/progress', verifyCsrf, logChallengeProgress);

export default router;
