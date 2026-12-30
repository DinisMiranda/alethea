import { config } from '../config.js';
import { forbidden, HttpError } from '../lib/errors.js';
import { callService } from '../lib/http.js';

/** Papel de alguém numa campanha, perguntado ao serviço Campanhas com o token de quem faz o pedido. */
export function createCampanhas({ http = callService } = {}) {
  return {
    async papel(campaignId, userId, token) {
      const res = await http(`${config.campaignsUrl}/api/campaigns/${campaignId}/members/${userId}`, { token });
      if (res.status === 200 && res.body?.role) return res.body.role;
      if (res.status === 403 || res.status === 404) throw forbidden('Não fazes parte desta campanha.');
      throw new HttpError(502, 'Não foi possível confirmar a campanha.');
    },
    /** O que a TV mostra da mesa. É uma cópia do momento em que se liga: a TV não tem acesso ao Campanhas. */
    async mesa(campaignId, token) {
      const res = await http(`${config.campaignsUrl}/api/campaigns/${campaignId}`, { token });
      if (res.status !== 200) throw new HttpError(502, 'Não foi possível ler a campanha.');
      const { name, system, members = [] } = res.body;
      return { nome: name, sistema: system, membros: members.map((m) => ({ nome: m.username ?? 'Jogador', papel: m.role })) };
    },
  };
}

/** Os PV das personagens vivem no serviço Personagens; estas rotas internas não passam no gateway. */
export function createFichas({ http = callService } = {}) {
  const base = `${config.charactersUrl}/internal/characters`;
  return {
    async ler(ids, opcoes) {
      if (!ids.length) return [];
      const res = await http(`${base}?ids=${ids.join(',')}`, opcoes);
      if (res.status !== 200) throw new HttpError(502, 'Não foi possível ler as fichas.');
      return res.body;
    },
    /** Devolve o recurso como ficou ({ atual, maximo }). */
    async guardarRecurso({ characterId, campaignId, recurso, atual }) {
      const res = await http(`${base}/${characterId}/resources/${recurso}`, { method: 'PUT', body: JSON.stringify({ campaignId, atual }) });
      if (res.status === 404) throw new HttpError(404, 'Essa ficha já não está nesta campanha.');
      if (res.status !== 200) throw new HttpError(502, 'Não foi possível guardar os PV na ficha.');
      return res.body;
    },
  };
}
