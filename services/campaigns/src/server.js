import { config } from './config.js';
import { pool, migrate } from './db.js';
import { connectEvents, subscribe } from './lib/events.js';
import { logger } from './lib/logger.js';
import { campaignModel } from './models/campaignModel.js';
import { sessionModel } from './models/sessionModel.js';
import { noteModel } from './models/noteModel.js';
import { diarioModel } from './models/diarioModel.js';
import { createCampaignService } from './services/campaignService.js';
import { createApp } from './app.js';

// No Swarm a base de dados pode ainda estar a arrancar ou a mudar de primário: tenta de novo
// em vez de terminar (o que faria o Swarm marcar a atualização como falhada).
for (let tentativa = 1; ; tentativa++) {
  try { await migrate(); break; } catch (err) {
    if (tentativa >= 20) throw err;
    logger.warn({ tentativa, err: err.message }, 'base de dados indisponível, nova tentativa');
    await new Promise((r) => setTimeout(r, 3000));
  }
}
await connectEvents();

const service = createCampaignService({ campaigns: campaignModel, sessions: sessionModel, notes: noteModel, diario: diarioModel });
await subscribe('campaigns.utilizadores', ['utilizador.eliminado'], (e) => service.onUserDeleted(e.payload.userId));

const app = createApp({ service, health: () => pool.query('SELECT 1').then(() => true) });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'campaigns a ouvir'));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
