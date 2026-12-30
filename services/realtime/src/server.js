import { config } from './config.js';
import { pool, migrate } from './db.js';
import { connectEvents, subscribe } from './lib/events.js';
import { logger } from './lib/logger.js';
import { combateModel } from './models/combateModel.js';
import { createCampanhas, createFichas } from './services/clientes.js';
import { createCombateService } from './services/combateService.js';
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

const service = createCombateService({ combates: combateModel, campanhas: createCampanhas(), fichas: createFichas() });
const limpeza = {
  'utilizador.eliminado': (p) => service.onUserDeleted(p.userId),
  'campanha.eliminada': (p) => service.onCampaignDeleted(p.campaignId),
  'membro.removido': (p) => service.onMemberRemoved(p.campaignId, p.userId),
};
await subscribe('realtime.limpeza', Object.keys(limpeza), (e) => limpeza[e.type](e.payload));

const app = createApp({ service, health: () => pool.query('SELECT 1').then(() => true) });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'realtime a ouvir'));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
