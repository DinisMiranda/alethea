import { forbidden, notFound } from '../lib/errors.js';

const hora = (iso) => new Date(iso).toLocaleString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' });

/**
 * Transforma cada evento em avisos para as pessoas certas.
 * Os textos seguem o tom de voz do Design System: por tu, curtos e a dizer o que fazer.
 */
export function buildNotifications(event, recipients) {
  const p = event.payload;
  const eventId = `${event.type}:${event.at}:${p.campaignId ?? p.userId}`;
  const make = (userId, title, body, data = {}) => ({ userId, type: event.type, title, body, data, eventId });

  switch (event.type) {
    case 'utilizador.registado':
      return [make(p.userId, 'Bem-vindo à Alethea!', 'Cria a tua primeira personagem ou entra numa campanha com um código.')];
    case 'convite.criado':
      return [make(p.userId, `Convite para ${p.campaignName}`, `Entra com o código ${p.joinCode}.`, { campaignId: p.campaignId, joinCode: p.joinCode })];
    case 'sessao.agendada':
      return recipients.map((u) => make(u, `Nova sessão: ${p.title}`, `${p.campaignName} · ${hora(p.scheduledAt)}. Confirma se vais estar presente.`, { campaignId: p.campaignId, sessionId: p.sessionId }));
    case 'dado.lancado':
      return recipients.filter((u) => u !== p.userId).map((u) => make(u, `${p.username} rolou ${p.total}`, `${p.label ?? p.expression} (${p.expression})`, { campaignId: p.campaignId }));
    default:
      return [];
  }
}

export function createNotificationService({ notifications, members }) {
  async function owned(id, userId) {
    const n = await notifications.findById(id);
    if (!n) throw notFound('Notificação');
    if (n.userId !== userId) throw forbidden();
    return n;
  }
  return {
    list: (userId, unreadOnly) => notifications.list(userId, unreadOnly),
    async markRead(id, userId) {
      await owned(id, userId);
      return notifications.markRead(id);
    },
    markAllRead: (userId) => notifications.markAllRead(userId),
    async remove(id, userId) {
      await owned(id, userId);
      await notifications.remove(id);
    },
    async handleEvent(event) {
      if (event.type === 'utilizador.eliminado') return notifications.removeByUser(event.payload.userId);
      const needsMembers = ['sessao.agendada', 'dado.lancado'].includes(event.type);
      const recipients = needsMembers ? await members(event.payload.campaignId) : [];
      const items = buildNotifications(event, recipients);
      if (items.length) await notifications.createMany(items);
      return items.length;
    },
  };
}
