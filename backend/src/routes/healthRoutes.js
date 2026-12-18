import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { getInflightRequests } from '../middleware/overloadProtection.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbConnected = isDatabaseConnected();

  return sendSuccess(res, {
    statusCode: dbConnected ? 200 : 503,
    message: dbConnected ? 'Service healthy' : 'Database unavailable',
    data: {
      status: dbConnected ? 'ok' : 'degraded',
      uptimeSeconds: Math.round(process.uptime()),
      inflightRequests: getInflightRequests(),
      dependencies: {
        mongodb: dbConnected ? 'connected' : 'disconnected',
      },
    },
  });
});

export default router;
