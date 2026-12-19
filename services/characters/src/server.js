import mongoose from 'mongoose';
import { config } from './config.js';
import { connectEvents, subscribe } from './lib/events.js';
import { logger } from './lib/logger.js';
import { characterModel } from './models/characterModel.js';
import { createCharacterService } from './services/characterService.js';
import { createApp } from './app.js';

await mongoose.connect(config.mongoUrl);
logger.info('ligado ao MongoDB');
await connectEvents();

const service = createCharacterService({ characters: characterModel });
await subscribe('characters.utilizadores', ['utilizador.eliminado'], (e) => service.onUserDeleted(e.payload.userId));
await subscribe('characters.campanhas', ['campanha.eliminada', 'membro.removido'], (e) => (e.type === 'campanha.eliminada'
  ? service.onCampaignDeleted(e.payload.campaignId)
  : service.onMemberRemoved(e.payload.campaignId, e.payload.userId)));

const app = await createApp({ service, health: async () => mongoose.connection.readyState === 1 });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'characters a ouvir'));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  });
}
