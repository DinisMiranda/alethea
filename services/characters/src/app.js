import { hostname } from 'node:os';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { logger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { requireAuth } from './lib/auth.js';
import { createRoutes } from './routes/index.js';
import { createCharacterController } from './controllers/characterController.js';
import { typeDefs, createResolvers } from './graphql/schema.js';
import { openapi } from './docs/openapi.js';

export async function createApp({ service, health = async () => true }) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(cors());
  // Identifica a réplica que respondeu (demonstração de escala no Swarm).
  app.use((req, res, next) => { res.set('X-Instance', hostname()); next(); });
  app.use(express.json({ limit: '500kb' }));
  app.use(pinoHttp({
    logger,
    customProps: (req) => ({ requestId: req.headers['x-request-id'] }),
    autoLogging: { ignore: (req) => req.url === '/health' || req.url === '/live' }, // o healthcheck corre a cada 10 s
  }));

  // Liveness (healthcheck do Docker): o processo responde. Não depende da base de dados, para o
  // Swarm não matar réplicas sãs enquanto o PostgreSQL ou o MongoDB mudam de primário.
  app.get('/live', (req, res) => res.json({ status: 'ok' }));
  app.get('/health', async (req, res) => {
    const ok = await health().catch(() => false);
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', service: 'characters' });
  });
  app.use('/api/characters/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api/characters/openapi.json', (req, res) => res.json(openapi));

  const apollo = new ApolloServer({ typeDefs, resolvers: createResolvers(service), introspection: true });
  await apollo.start();
  app.use('/api/characters/graphql', requireAuth, expressMiddleware(apollo, { context: async ({ req }) => ({ user: req.user, token: req.token }) }));

  const controller = createCharacterController(service);
  // Endpoints internos (rede overlay): o gateway não os expõe. Usados pelo serviço Tempo real.
  app.get('/internal/characters', controller.internalResumo);
  app.put('/internal/characters/:id/resources/:key', controller.internalSetResource);
  app.use('/api/characters', createRoutes(controller));
  app.use(errorHandler);
  return app;
}
