import { Router } from 'express';
import {
  createAiChat,
  deleteAiChat,
  getAiChat,
  getAiRecommendations,
  listAiChats,
  postAiChat,
  renameAiChat,
} from '../controllers/aiController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use(requireAuth, aiLimiter, verifyCsrf);

router.post('/recommendations', getAiRecommendations);
router.get('/chats', listAiChats);
router.post('/chats', createAiChat);
router.get('/chats/:id', getAiChat);
router.patch('/chats/:id', renameAiChat);
router.delete('/chats/:id', deleteAiChat);
router.post('/chat', postAiChat);

export default router;
