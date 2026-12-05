import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { logger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { createRoutes } from './routes/index.js';
import { createNotificationController } from './controllers/notificationController.js';
import { openapi } from './docs/openapi.js';

export function createApp({ service, health = async () => true }) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp({ logger, customProps: (req) => ({ requestId: req.headers['x-request-id'] }) }));
  app.get('/health', async (req, res) => {
    const ok = await health().catch(() => false);
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', service: 'notifications' });
  });
  app.use('/api/notifications/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api/notifications/openapi.json', (req, res) => res.json(openapi));
  app.use('/api/notifications', createRoutes(createNotificationController(service)));
  app.use(errorHandler);
  return app;
}
