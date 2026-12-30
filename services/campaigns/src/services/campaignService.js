import crypto from 'node:crypto';
import { config } from '../config.js';
import { conflict, forbidden, HttpError, notFound } from '../lib/errors.js';
import { callService } from '../lib/http.js';
import { publish } from '../lib/events.js';
import { personalizacaoVazia } from '../controllers/personalizacao.js';

/** Nomes de sistema iguais sem contar maiúsculas e espaços ("D&D 5e" e "d&d 5e "). */
const mesmoSistema = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newJoinCode = () => Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');

/** Regras de negócio das campanhas, membros, sessões e notas. */
export function createCampaignService({ campaigns, sessions, notes, diario, events = { publish }, http = callService }) {
  async function requireMember(campaignId, userId) {
    const campaign = await campaigns.findById(campaignId);
    if (!campaign) throw notFound('Campanha');
    const role = await campaigns.getRole(campaignId, userId);
    if (!role) throw forbidden('Não fazes parte desta campanha.');
    return { campaign, role };
  }
  async function requireMaster(campaignId, userId) {
    const ctx = await requireMember(campaignId, userId);
    if (ctx.role !== 'mestre') throw forbidden('Só o mestre pode fazer isto.');
    return ctx;
  }

  return {
    requireMember,
    list: (userId, role) => campaigns.listForUser(userId, role),
    async get(id, userId) {
      const { campaign, role } = await requireMember(id, userId);
      return { ...campaign, role, members: await campaigns.listMembers(id) };
    },
    async create(userId, data, username) {
      for (let i = 0; i < 5; i++) {
        try {
          return await campaigns.create({ ...data, ownerId: userId, ownerUsername: username, joinCode: newJoinCode() });
        } catch (err) {
          if (err.code !== '23505') throw err; // código repetido: tenta outro
        }
      }
      throw new HttpError(500, 'Não foi possível gerar um código de entrada.');
    },
    async update(id, userId, data) {
      const { campaign } = await requireMaster(id, userId);
      // As fichas e a personalização dependem do sistema: com conteúdo ajustado, mudar de sistema deixava-o sem sentido.
      if (data.system !== undefined && campaign.personalizada && !mesmoSistema(data.system, campaign.system)) {
        throw conflict('Repõe a personalização antes de mudar de sistema.');
      }
      // A mesma guarda corre no UPDATE: uma personalização gravada entretanto (outro dispositivo) também conta.
      const atualizada = await campaigns.update(id, data);
      if (!atualizada) throw conflict('Repõe a personalização antes de mudar de sistema.');
      return atualizada;
    },

    /** Personalização do sistema: todos os membros a leem, só o mestre a muda. */
    async getPersonalizacao(id, userId) {
      await requireMember(id, userId);
      return campaigns.getPersonalizacao(id);
    },
    async setPersonalizacao(id, userId, personalizacao) {
      await requireMaster(id, userId);
      if (personalizacaoVazia(personalizacao)) {
        await campaigns.clearPersonalizacao(id);
        return { personalizacao: null, atualizadaEm: null };
      }
      return campaigns.setPersonalizacao(id, personalizacao);
    },
    async reporPersonalizacao(id, userId) {
      await requireMaster(id, userId);
      await campaigns.clearPersonalizacao(id);
    },
    async remove(id, userId) {
      await requireMaster(id, userId);
      await campaigns.remove(id);
      // As fichas vivem noutro serviço: o Personagens solta-as da campanha.
      events.publish('campanha.eliminada', { campaignId: id });
    },

    async members(id, userId) {
      await requireMember(id, userId);
      return campaigns.listMembers(id);
    },
    /** Só para a rede interna (Notificações): não verifica o token. */
    internalMembers: (id) => campaigns.listMembers(id),
    /** Usado pelo serviço Personagens para confirmar se alguém é membro. */
    async membership(id, memberId, userId) {
      await requireMember(id, userId);
      const role = await campaigns.getRole(id, memberId);
      if (!role) throw notFound('Membro');
      return { campaignId: id, userId: memberId, role };
    },
    async removeMember(id, memberId, userId) {
      const { campaign } = await requireMember(id, userId);
      const isSelf = memberId === userId;
      if (!isSelf && campaign.ownerId !== userId) throw forbidden('Só o mestre pode remover jogadores.');
      if (memberId === campaign.ownerId) throw new HttpError(400, 'O mestre não pode sair da própria campanha. Elimina-a em vez disso.');
      if (!(await campaigns.removeMember(id, memberId))) throw notFound('Membro');
      events.publish('membro.removido', { campaignId: id, userId: memberId });
    },

    /** Convite por nome de utilizador: chamada síncrona ao Auth para confirmar que a pessoa existe. */
    async invite(id, userId, username, token) {
      const { campaign } = await requireMaster(id, userId);
      const res = await http(`${config.authUrl}/api/users/by-username/${encodeURIComponent(username)}`, { token });
      if (res.status === 404) throw notFound('Utilizador');
      if (res.status !== 200) throw new HttpError(502, 'Não foi possível confirmar o utilizador.');
      const invited = res.body;
      events.publish('convite.criado', { campaignId: id, campaignName: campaign.name, userId: invited.id, joinCode: campaign.joinCode });
      return { invited, joinCode: campaign.joinCode };
    },
    async join(userId, code, username) {
      const campaign = await campaigns.findByJoinCode(code.toUpperCase());
      if (!campaign) throw notFound('Campanha com esse código');
      if (await campaigns.getRole(campaign.id, userId)) throw conflict('Já fazes parte desta campanha.');
      await campaigns.addMember(campaign.id, userId, 'jogador', username);
      return campaign;
    },

    async listSessions(id, userId) {
      await requireMember(id, userId);
      return sessions.list(id);
    },
    async createSession(id, userId, data) {
      const { campaign } = await requireMaster(id, userId);
      const session = await sessions.create(id, data);
      events.publish('sessao.agendada', { campaignId: id, campaignName: campaign.name, sessionId: session.id, title: session.title, scheduledAt: session.scheduledAt });
      return session;
    },
    async updateSession(sessionId, userId, data) {
      const session = await sessions.findById(sessionId);
      if (!session) throw notFound('Sessão');
      await requireMaster(session.campaignId, userId);
      return sessions.update(sessionId, data);
    },
    async removeSession(sessionId, userId) {
      const session = await sessions.findById(sessionId);
      if (!session) throw notFound('Sessão');
      await requireMaster(session.campaignId, userId);
      await sessions.remove(sessionId);
    },
    async setAttendance(sessionId, userId, status) {
      const session = await sessions.findById(sessionId);
      if (!session) throw notFound('Sessão');
      await requireMember(session.campaignId, userId);
      await sessions.setAttendance(sessionId, userId, status);
      return { sessionId, userId, status };
    },

    /** Diário: NPCs e locais. Só o mestre escreve; os jogadores só recebem o que ele já revelou. */
    async listDiario(id, userId) {
      const { role } = await requireMember(id, userId);
      return diario.list(id, role !== 'mestre');
    },
    async createRegisto(id, userId, data) {
      await requireMaster(id, userId);
      return diario.create(id, data);
    },
    async updateRegisto(id, registoId, userId, data) {
      await requireMaster(id, userId);
      const registo = await diario.update(id, registoId, data);
      if (!registo) throw notFound('Registo');
      return registo;
    },
    async removeRegisto(id, registoId, userId) {
      await requireMaster(id, userId);
      if (!(await diario.remove(id, registoId))) throw notFound('Registo');
    },

    listNotes: (userId, campaignId) => notes.list(userId, campaignId),
    /** Uma nota só se liga a uma sessão da sua própria campanha, e só enquanto o dono for membro dela. */
    async assertSessaoDaCampanha(sessionId, campaignId, userId) {
      if (!campaignId) throw new HttpError(400, 'Só uma nota de campanha pode ficar ligada a uma sessão.');
      await requireMember(campaignId, userId);
      const session = await sessions.findById(sessionId);
      if (!session) throw notFound('Sessão');
      if (session.campaignId !== campaignId) throw new HttpError(400, 'Essa sessão é de outra campanha.');
    },
    async getNote(id, userId) {
      const note = await notes.findById(id);
      if (!note) throw notFound('Nota');
      if (note.ownerId !== userId) throw forbidden();
      return note;
    },
    async createNote(userId, data) {
      if (data.campaignId) await requireMember(data.campaignId, userId);
      if (data.sessionId) await this.assertSessaoDaCampanha(data.sessionId, data.campaignId, userId);
      return notes.create(userId, data);
    },
    async updateNote(id, userId, data) {
      const note = await this.getNote(id, userId);
      if (data.sessionId) await this.assertSessaoDaCampanha(data.sessionId, note.campaignId, userId);
      return notes.update(id, data);
    },
    async removeNote(id, userId) {
      await this.getNote(id, userId);
      await notes.remove(id);
    },

    /** Consistência eventual: quando o Auth elimina uma conta, apagamos os dados dessa pessoa. */
    /** As campanhas do mestre vão com a conta: quem guarda dados delas (fichas, combates) tem de saber. */
    async onUserDeleted(userId) {
      for (const campaignId of await campaigns.removeUserEverywhere(userId)) events.publish('campanha.eliminada', { campaignId });
    },
  };
}
