import { Router } from 'express';
import { updateProfile } from '../controllers/userController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.patch('/profile', requireAuth, verifyCsrf, updateProfile);

export default router;
