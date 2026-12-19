import { Router } from 'express';
import {
  getAnalyticsCategories,
  getAnalyticsSummary,
  getAnalyticsTrends,
} from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', getAnalyticsSummary);
router.get('/trends', getAnalyticsTrends);
router.get('/categories', getAnalyticsCategories);

export default router;
