import { config } from '../config.js';
import { forbidden, HttpError, notFound } from '../lib/errors.js';
import { publish } from '../lib/events.js';
import { callService } from '../lib/http.js';

const LISTS = ['skills', 'rituals', 'weapons'];
export const LIMITE_LISTA = 60;

/**
 * Ordem Paranormal separa o bónus de uma perícia em treino (0, 5, 10, 15) e outros bónus.
 * Quando vêm, o bónus total passa a ser a soma e "treinada" quer dizer treino > 0.
 * O serviço Dados continua a ler só o "bonus".
 */
export function normalizarPericia(p) {
  if (p.treino === undefined && p.outro === undefined) return p;
  const treino = p.treino ?? 0;
  const outro = p.outro ?? 0;
  return { ...p, treino, outro, bonus: treino + outro, treinada: treino > 0 };
}

// Um item novo recebe sempre um id gerado pelo Mongo.
const semId = ({ id: _a, _id: _b, ...p }) => p;

/** O id que a app recebeu no GET volta como _id, para um PATCH com a lista não gerar ids novos. */
function comId({ id, _id, ...p }) {
  const manter = _id ?? id;
  return manter ? { ...p, _id: manter } : p;
}

const normalizarFicha = (data) => (data.skills ? { ...data, skills: data.skills.map((p) => comId(normalizarPericia(p))) } : data);

/** A história é privada: quem não é dono da ficha recebe-a sem esse campo. */
function vistaPara(c, userId) {
  if (c.ownerId === userId) return c;
  const o = typeof c.toJSON === 'function' ? c.toJSON() : { ...c };
  delete o.historia;
  return o;
}

/** Os recursos vêm do Mongo num Map; em JSON são um objeto. */
const simples = (recursos) => (recursos instanceof Map ? Object.fromEntries(recursos) : recursos ?? {});

export function createCharacterService({ characters, http = callService, events = { publish } }) {
  async function owned(id, userId) {
    const c = await characters.findById(id);
    if (!c) throw notFound('Personagem');
    if (c.ownerId !== userId) throw forbidden('Esta personagem não é tua.');
    return c;
  }

  async function guardarRecurso(c, key, atual) {
    if (!/^[a-z]{2,14}$/.test(key)) throw notFound('Recurso');
    const r = c.resources instanceof Map ? c.resources.get(key) : Object.hasOwn(c.resources ?? {}, key) ? c.resources[key] : undefined;
    if (!r) throw notFound('Recurso');
    return characters.update(c.id, { [`resources.${key}.atual`]: Math.max(0, Math.min(atual, r.maximo)) });
  }

  /** A mesa de combate mostra os PV da ficha: quem a tem aberta recebe os novos logo. */
  function avisarRecurso(c) {
    if (c?.campaignId) events.publish('personagem.recurso', { campaignId: c.campaignId, characterId: c.id });
    return c;
  }

  /** Chamada síncrona ao serviço Campanhas: só membros podem associar personagens à campanha. */
  async function assertMember(campaignId, userId, token) {
    const res = await http(`${config.campaignsUrl}/api/campaigns/${campaignId}/members/${userId}`, { token });
    if (res.status === 200) return;
    if (res.status === 403 || res.status === 404) throw forbidden('Não fazes parte desta campanha.');
    throw new HttpError(502, 'Não foi possível confirmar a campanha.');
  }

  return {
    async list(userId, campaignId, token) {
      if (!campaignId) return characters.list({ ownerId: userId });
      await assertMember(campaignId, userId, token);
      return (await characters.list({ campaignId })).map((c) => vistaPara(c, userId));
    },
    /** O dono vê sempre a ficha; os outros só se forem membros da campanha onde ela está. */
    async get(id, userId, token) {
      const c = await characters.findById(id);
      if (!c) throw notFound('Personagem');
      if (c.ownerId === userId) return c;
      if (!c.campaignId) throw forbidden('Esta personagem não é tua.');
      await assertMember(c.campaignId, userId, token);
      return vistaPara(c, userId);
    },
    async create(userId, data, token) {
      if (data.campaignId) await assertMember(data.campaignId, userId, token);
      return characters.create({ ...normalizarFicha(data), ownerId: userId });
    },
    async update(id, userId, data, token) {
      await owned(id, userId);
      if (data.campaignId) await assertMember(data.campaignId, userId, token);
      const c = await characters.update(id, normalizarFicha(data));
      return data.resources ? avisarRecurso(c) : c;
    },
    async remove(id, userId) {
      await owned(id, userId);
      await characters.remove(id);
    },
    async listItems(id, userId, field, token) {
      if (!LISTS.includes(field)) throw notFound('Lista');
      return (await this.get(id, userId, token))[field];
    },
    async addItem(id, userId, field, item) {
      if (!LISTS.includes(field)) throw notFound('Lista');
      await owned(id, userId);
      const c = await characters.pushItem(id, field, field === 'skills' ? semId(normalizarPericia(item)) : item, LIMITE_LISTA);
      if (!c) throw new HttpError(400, `A ficha já tem o máximo de ${LIMITE_LISTA} itens nesta lista.`);
      return c[field];
    },
    async removeItem(id, userId, field, itemId) {
      if (!LISTS.includes(field)) throw notFound('Lista');
      await owned(id, userId);
      await characters.pullItem(id, field, itemId);
    },
    /** Alterar PV/PE/SAN durante a sessão (a barra de recursos da ficha). */
    async setResource(id, userId, key, atual) {
      return avisarRecurso(await guardarRecurso(await owned(id, userId), key, atual));
    },

    // Só para a rede interna (mesa de combate): o serviço Tempo real já confirmou o papel de quem pede.
    /** Dono, campanha e recursos de várias fichas. As que não existem ficam de fora. */
    async internalResumo(ids) {
      const lidas = await characters.list({ _id: { $in: ids } });
      return lidas.map((c) => ({ id: c.id, name: c.name, ownerId: c.ownerId, campaignId: c.campaignId ?? null, resources: simples(c.resources) }));
    },
    /** Só mexe na ficha se ela ainda estiver nessa campanha. */
    async internalSetResource(id, campaignId, key, atual) {
      const c = await characters.findById(id);
      if (!c || c.campaignId !== campaignId) throw notFound('Personagem');
      const { atual: novo, maximo } = simples((await guardarRecurso(c, key, atual)).resources)[key];
      return { atual: novo, maximo };
    },
    onUserDeleted: (userId) => characters.removeByOwner(userId),
    /** A campanha foi eliminada: as fichas dela ficam soltas (o dono continua a tê-las). */
    onCampaignDeleted: (campaignId) => characters.soltarDaCampanha(campaignId, undefined),
    /** Um jogador saiu ou foi removido: as fichas dele deixam de estar à vista da mesa. */
    onMemberRemoved: (campaignId, userId) => characters.soltarDaCampanha(campaignId, userId),
  };
}
