import { config } from './config.js';
import { pool, migrate } from './db.js';
import { connectEvents } from './lib/events.js';
import { logger } from './lib/logger.js';
import { userModel } from './models/userModel.js';
import { createApp } from './app.js';

await migrate();
await connectEvents();

const app = createApp({ users: userModel, health: () => pool.query('SELECT 1').then(() => true) });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'auth a ouvir'));

// Encerramento gracioso: o Swarm envia SIGTERM ao reduzir réplicas ou atualizar o serviço.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
