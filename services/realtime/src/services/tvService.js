import crypto from 'node:crypto';
import { forbidden, HttpError, notFound } from '../lib/errors.js';

const MINUTO = 60_000;
/** O código tem de ser escrito depressa; depois de ligada, a TV vale para uma sessão de jogo. */
export const ESPERA_MS = 10 * MINUTO;
export const SESSAO_MS = 12 * 60 * MINUTO;
/** Com 10 000 códigos possíveis, poucas TVs à espera tornam improvável um engano acertar na TV de outra mesa. */
const MAXIMO_A_ESPERA = 500;

const resumo = (token) => crypto.createHash('sha256').update(token).digest('hex');
const novoCodigo = () => String(crypto.randomInt(0, 10_000)).padStart(4, '0');

/**
 * Vista TV: a TV mostra um código, o mestre aprova-o na app e ela passa a receber o combate dessa campanha.
 * O token da TV é opaco e só de leitura: não serve em mais nenhuma rota, e o mestre pode cancelá-lo.
 */
export function createTvService({ tvs, campanhas, aoMudar = () => {}, agora = Date.now, codigo = novoCodigo }) {
  async function exigirMestre(campaignId, quem) {
    if (await campanhas.papel(campaignId, quem.userId, quem.token) !== 'mestre') throw forbidden('Só o mestre pode ligar a TV.');
  }
  async function abrirComoMestre(id, quem) {
    const tv = await tvs.porId(id);
    if (!tv) throw notFound('TV');
    await exigirMestre(tv.campaignId, quem);
    return tv;
  }
  async function daToken(token) {
    const tv = token ? await tvs.porToken(resumo(token)) : null;
    if (!tv) throw new HttpError(401, 'Esta TV já não está ligada.');
    return tv;
  }

  return {
    /** Pedido pela TV, sem sessão. */
    async pedirCodigo() {
      const token = crypto.randomBytes(32).toString('base64url');
      const expiraEm = new Date(agora() + ESPERA_MS);
      for (let i = 0; i < 20; i++) {
        const c = codigo();
        if (await tvs.criar({ codigo: c, tokenHash: resumo(token), expiraEm, maximoAEspera: MAXIMO_A_ESPERA })) return { codigo: c, token, expiraEm };
      }
      throw new HttpError(503, 'Há demasiadas TVs à espera. Tenta daqui a pouco.');
    },
    /** O que a TV pergunta enquanto espera, e depois de cada vez que volta a ligar. */
    async estado(token) {
      const { campaignId, mesa, opcoes, expiraEm } = await daToken(token);
      return { ligada: !!campaignId, mesa, opcoes, expiraEm };
    },
    /** Quem abriu a ligação em tempo real, se já tiver sido aprovada. */
    async entrar(token) {
      const tv = await daToken(token);
      if (!tv.campaignId) throw new HttpError(401, 'Esta TV ainda não foi aprovada.');
      return { campaignId: tv.campaignId, userId: null, papel: 'tv', tvId: tv.id, opcoes: tv.opcoes, expiraEm: new Date(tv.expiraEm).getTime() };
    },

    async ligar({ codigo: c, campaignId, opcoes }, quem) {
      await exigirMestre(campaignId, quem);
      const mesa = await campanhas.mesa(campaignId, quem.token);
      const tv = await tvs.ligar(c, { campaignId, mestreId: quem.userId, mesa, opcoes, expiraEm: new Date(agora() + SESSAO_MS) });
      if (!tv) throw new HttpError(404, 'Esse código não está em nenhuma TV. Confirma o que aparece no ecrã.');
      return tv;
    },
    async listar(campaignId, quem) {
      await exigirMestre(campaignId, quem);
      return tvs.daCampanha(campaignId);
    },
    async mudar(id, opcoes, quem) {
      const antes = await abrirComoMestre(id, quem);
      const tv = await tvs.mudarOpcoes(id, { ...antes.opcoes, ...opcoes });
      if (!tv) throw notFound('TV');
      aoMudar(id, { fim: false });
      return tv;
    },
    async desligar(id, quem) {
      await abrirComoMestre(id, quem);
      await tvs.remover(id);
      aoMudar(id, { fim: true });
    },

    onCampaignDeleted: (campaignId) => tvs.removerDaCampanha(campaignId),
    async onUserDeleted(userId) {
      for (const id of await tvs.removerDoMestre(userId)) aoMudar(id, { fim: true });
    },
  };
}
