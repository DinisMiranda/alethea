import mongoose from 'mongoose';
import { config } from './config.js';
import { connectEvents, subscribe } from './lib/events.js';
import { logger } from './lib/logger.js';
import { notificationModel } from './models/notificationModel.js';
import { createNotificationService } from './services/notificationService.js';
import { fetchMembers } from './services/membersClient.js';
import { createApp } from './app.js';

await mongoose.connect(config.mongoUrl);
logger.info('ligado ao MongoDB');
await connectEvents();

const service = createNotificationService({ notifications: notificationModel, members: fetchMembers });
await subscribe(
  'notifications.eventos',
  ['utilizador.registado', 'utilizador.eliminado', 'convite.criado', 'sessao.agendada', 'dado.lancado'],
  async (event) => {
    const n = await service.handleEvent(event);
    logger.info({ event: event.type, notificacoes: n }, 'evento processado');
  },
);

const app = createApp({ service, health: async () => mongoose.connection.readyState === 1 });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'notifications a ouvir'));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  });
}
