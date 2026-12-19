import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/register', register);
router.post('/login', loginLimiter, login);
router.post('/logout', verifyCsrf, logout);
router.get('/me', requireAuth, getMe);

export default router;
