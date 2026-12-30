import crypto from 'node:crypto';
import { config } from './config.js';
import { pool, migrate } from './db.js';
import { connectEvents, publish, subscribe } from './lib/events.js';
import { logger } from './lib/logger.js';
import { combateModel } from './models/combateModel.js';
import { tvModel } from './models/tvModel.js';
import { createCampanhas, createFichas } from './services/clientes.js';
import { createCombateService } from './services/combateService.js';
import { createTvService } from './services/tvService.js';
import { createAutenticar } from './controllers/ligacaoController.js';
import { createApp } from './app.js';
import { createTempoReal } from './ws.js';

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

// Avisa as ligações desta réplica logo e as das outras por evento.
const REPLICA = crypto.randomUUID();
let tempoReal;
const avisar = (campaignId) => {
  tempoReal.difundir(campaignId);
  publish('combate.atualizado', { campaignId, replica: REPLICA });
};
const campanhas = createCampanhas();
const service = createCombateService({ combates: combateModel, campanhas, fichas: createFichas(), avisar });
const tvs = createTvService({
  tvs: tvModel, campanhas,
  aoMudar(tvId, { fim }) {
    tempoReal.mudarTv(tvId, { fim });
    publish('combate.tv', { tvId, fim, replica: REPLICA });
  },
});
tempoReal = createTempoReal({ autenticar: createAutenticar(service, tvs), estado: service.estado });

const limpeza = {
  'utilizador.eliminado': async (p) => { await service.onUserDeleted(p.userId); await tvs.onUserDeleted(p.userId); },
  'campanha.eliminada': async (p) => { await service.onCampaignDeleted(p.campaignId); await tvs.onCampaignDeleted(p.campaignId); },
  'membro.removido': (p) => service.onMemberRemoved(p.campaignId, p.userId),
};
await subscribe('realtime.limpeza', Object.keys(limpeza), (e) => limpeza[e.type](e.payload));

// Estes chegam a todas as réplicas, porque cada uma tem as suas ligações abertas.
const difusao = {
  'combate.atualizado': (p) => p.replica !== REPLICA && tempoReal.difundir(p.campaignId),
  'personagem.recurso': (p) => tempoReal.difundir(p.campaignId), // PV mudados na ficha, fora do combate
  'combate.tv': (p) => p.replica !== REPLICA && tempoReal.mudarTv(p.tvId, p),
  'dado.lancado': (p) => tempoReal.mostrarDado(p),
  'utilizador.eliminado': (p) => tempoReal.expulsar({ userId: p.userId }),
  'campanha.eliminada': (p) => tempoReal.expulsar({ campaignId: p.campaignId }),
  'membro.removido': (p) => tempoReal.expulsar(p),
};
await subscribe('realtime.difusao', Object.keys(difusao), (e) => difusao[e.type](e.payload), { porReplica: true });

const app = createApp({ service, tvs, health: () => pool.query('SELECT 1').then(() => true) });
const server = app.listen(config.port, () => logger.info({ port: config.port }, 'realtime a ouvir'));
tempoReal.ligar(server);

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logger.info({ signal }, 'a encerrar');
    tempoReal.fechar();
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
