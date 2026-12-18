import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { initSocketServer } from './sockets/seatSocket.js';
import { logger } from './utils/logger.js';
import {
  startHoldExpirationWorker,
  stopHoldExpirationWorker,
} from './workers/holdExpirationWorker.js';

async function bootstrap() {
  validateEnv();

  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);

  initSocketServer(httpServer);
  startHoldExpirationWorker();

  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;

  httpServer.listen(env.port, () => {
    logger.info('Concert Seat Booking API server listening', {
      port: env.port,
      nodeEnv: env.nodeEnv,
    });
  });

  const shutdown = async (signal) => {
    logger.info('Graceful shutdown initiated', { signal });
    stopHoldExpirationWorker();

    httpServer.close(async () => {
      await disconnectDatabase();
      logger.info('Shutdown completed');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: err.message, stack: err.stack });
  process.exit(1);
});
