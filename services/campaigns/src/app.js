import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { logger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { createRoutes } from './routes/index.js';
import { createCampaignController } from './controllers/campaignController.js';
import { openapi } from './docs/openapi.js';

export function createApp({ service, health = async () => true }) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '200kb' }));
  app.use(pinoHttp({ logger, customProps: (req) => ({ requestId: req.headers['x-request-id'] }) }));

  app.get('/health', async (req, res) => {
    const ok = await health().catch(() => false);
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', service: 'campaigns' });
  });
  app.use('/api/campaigns/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api/campaigns/openapi.json', (req, res) => res.json(openapi));

  const routes = createRoutes(createCampaignController(service));
  // Endpoint interno (rede overlay): o gateway não o expõe. Usado pelo serviço Notificações.
  app.get('/internal/campaigns/:id/members', async (req, res, next) => {
    try { res.json(await service.internalMembers(req.params.id)); } catch (err) { next(err); }
  });

  app.use('/api/campaigns', routes.campaigns);
  app.use('/api/sessions', routes.sessions);
  app.use('/api/notes', routes.notes);

  app.use(errorHandler);
  return app;
}
