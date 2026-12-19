import { Router } from 'express';
import { calculateCarbon, getFactors } from '../controllers/carbonController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.get('/factors', requireAuth, getFactors);
router.post('/calculate', requireAuth, verifyCsrf, calculateCarbon);

export default router;
