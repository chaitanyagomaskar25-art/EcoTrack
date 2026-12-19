import { Router } from 'express';
import { getDBStatus } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'ecotrack-api',
    status: 'ok',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: getDBStatus(),
    },
  });
});

export default router;
