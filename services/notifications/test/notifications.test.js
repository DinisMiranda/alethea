import { describe, expect, it, vi } from 'vitest';
import { buildNotifications, createNotificationService } from '../src/services/notificationService.js';

const at = '2026-12-05T18:00:00.000Z';

describe('notificações a partir de eventos', () => {
  it('sessão agendada avisa todos os membros', () => {
    const items = buildNotifications({ type: 'sessao.agendada', at, payload: { campaignId: 'c1', campaignName: 'A última profecia', sessionId: 's1', title: 'Sessão 7', scheduledAt: '2026-12-12T21:00:00Z' } }, ['rita', 'tiago']);
    expect(items.map((i) => i.userId)).toEqual(['rita', 'tiago']);
    expect(items[0].title).toBe('Nova sessão: Sessão 7');
  });

  it('dado lançado não avisa quem rolou', () => {
    const items = buildNotifications({ type: 'dado.lancado', at, payload: { campaignId: 'c1', userId: 'tiago', username: 'tiago', total: 17, expression: '1d20+3' } }, ['rita', 'tiago']);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ userId: 'rita', title: 'tiago rolou 17' });
  });

  it('conta eliminada apaga as notificações dessa pessoa', async () => {
    const notifications = { removeByUser: vi.fn() };
    const s = createNotificationService({ notifications, members: vi.fn() });
    await s.handleEvent({ type: 'utilizador.eliminado', at, payload: { userId: 'u9' } });
    expect(notifications.removeByUser).toHaveBeenCalledWith('u9');
  });
});
