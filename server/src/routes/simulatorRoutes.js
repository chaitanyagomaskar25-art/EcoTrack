import { Router } from 'express';
import {
  calculateSimulation,
  deleteScenario,
  listScenarios,
  saveScenario,
} from '../controllers/simulatorController.js';
import { requireAuth, verifyCsrf } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/calculate', verifyCsrf, calculateSimulation);
router.post('/scenarios', verifyCsrf, saveScenario);
router.get('/scenarios', listScenarios);
router.delete('/scenarios/:id', verifyCsrf, deleteScenario);

export default router;
