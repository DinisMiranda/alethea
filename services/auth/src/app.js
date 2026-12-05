import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { logger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { createRoutes } from './routes/index.js';
import { createAuthController } from './controllers/authController.js';
import { createAuthService } from './services/authService.js';
import { openapi } from './docs/openapi.js';

export function createApp({ users, health = async () => true }) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(pinoHttp({ logger, customProps: (req) => ({ requestId: req.headers['x-request-id'] }) }));

  app.get('/health', async (req, res) => {
    const ok = await health().catch(() => false);
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', service: 'auth' });
  });
  app.use('/api/auth/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api/auth/openapi.json', (req, res) => res.json(openapi));

  const routes = createRoutes(createAuthController(createAuthService({ users })));
  app.use('/api/auth', routes.auth);
  app.use('/api/users', routes.users);

  app.use(errorHandler);
  return app;
}
