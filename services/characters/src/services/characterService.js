import { config } from '../config.js';
import { forbidden, HttpError, notFound } from '../lib/errors.js';
import { callService } from '../lib/http.js';

const LISTS = ['skills', 'rituals', 'weapons'];

export function createCharacterService({ characters, http = callService }) {
  async function owned(id, userId) {
    const c = await characters.findById(id);
    if (!c) throw notFound('Personagem');
    if (c.ownerId !== userId) throw forbidden('Esta personagem não é tua.');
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
      return characters.list({ campaignId });
    },
    /** O dono vê sempre a ficha; os outros só se forem membros da campanha onde ela está. */
    async get(id, userId, token) {
      const c = await characters.findById(id);
      if (!c) throw notFound('Personagem');
      if (c.ownerId === userId) return c;
      if (!c.campaignId) throw forbidden('Esta personagem não é tua.');
      await assertMember(c.campaignId, userId, token);
      return c;
    },
    async create(userId, data, token) {
      if (data.campaignId) await assertMember(data.campaignId, userId, token);
      return characters.create({ ...data, ownerId: userId });
    },
    async update(id, userId, data, token) {
      await owned(id, userId);
      if (data.campaignId) await assertMember(data.campaignId, userId, token);
      return characters.update(id, data);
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
      return (await characters.pushItem(id, field, item))[field];
    },
    async removeItem(id, userId, field, itemId) {
      if (!LISTS.includes(field)) throw notFound('Lista');
      await owned(id, userId);
      await characters.pullItem(id, field, itemId);
    },
    /** Alterar PV/PE/SAN durante a sessão (a barra de recursos da ficha). */
    async setResource(id, userId, key, atual) {
      const c = await owned(id, userId);
      const r = c.resources?.[key];
      if (!r) throw notFound('Recurso');
      return characters.update(id, { [`resources.${key}.atual`]: Math.max(0, Math.min(atual, r.maximo)) });
    },
    onUserDeleted: (userId) => characters.removeByOwner(userId),
  };
}
