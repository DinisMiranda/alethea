import { describe, expect, it, vi } from 'vitest';
import { createCampaignService } from '../src/services/campaignService.js';

// Matriz de permissões: a Rita é mestre, o Tiago e a Ana são jogadores, o Zé não é da campanha.
function montar() {
  const camps = new Map([['c1', { id: 'c1', name: 'Véu', ownerId: 'rita', joinCode: 'ABC123' }]]);
  const papeis = { rita: 'mestre', tiago: 'jogador', ana: 'jogador' };
  const campaigns = {
    findById: async (id) => camps.get(id) ?? null,
    getRole: async (c, u) => (camps.has(c) ? papeis[u] ?? null : null),
    update: vi.fn(async (id, d) => ({ ...camps.get(id), ...d })),
    remove: vi.fn(async () => {}),
    listMembers: async () => [],
    removeMember: vi.fn(async () => true),
  };
  const sessions = {
    findById: async (id) => (id === 's1' ? { id: 's1', campaignId: 'c1' } : null),
    list: async () => [],
    create: vi.fn(async (c, d) => ({ id: 's2', campaignId: c, ...d })),
    update: vi.fn(async (id, d) => ({ id, ...d })),
    remove: vi.fn(async () => {}),
    setAttendance: vi.fn(async () => {}),
  };
  const http = vi.fn(async () => ({ status: 200, body: { id: 'u9', username: 'novo' } }));
  return createCampaignService({ campaigns, sessions, notes: {}, events: { publish: publicar }, http });
}
const publicar = vi.fn();

/** Operações que só o mestre pode fazer, cada uma como função de quem a pede. */
const SO_MESTRE = {
  'editar a campanha': (s, u) => s.update('c1', u, { name: 'Outro' }),
  'eliminar a campanha': (s, u) => s.remove('c1', u),
  'convidar': (s, u) => s.invite('c1', u, 'novo', 't'),
  'agendar sessão': (s, u) => s.createSession('c1', u, { title: 'S2' }),
  'editar sessão': (s, u) => s.updateSession('s1', u, { title: 'X' }),
  'apagar sessão': (s, u) => s.removeSession('s1', u),
  'remover outro jogador': (s, u) => s.removeMember('c1', 'ana', u),
};

describe('permissões: só o mestre', () => {
  for (const [nome, fazer] of Object.entries(SO_MESTRE)) {
    it(`${nome}: jogador e quem não é membro recebem 403, o mestre passa`, async () => {
      const s = montar();
      await expect(fazer(s, 'tiago')).rejects.toMatchObject({ status: 403 });
      await expect(fazer(s, 'ze')).rejects.toMatchObject({ status: 403 });
      await expect(fazer(s, 'rita')).resolves.not.toThrow();
    });
  }

  it('numa campanha que não existe dá 404', async () => {
    const s = montar();
    await expect(s.update('nada', 'rita', { name: 'X' })).rejects.toMatchObject({ status: 404 });
    await expect(s.remove('nada', 'rita')).rejects.toMatchObject({ status: 404 });
  });
});

describe('permissões: o que qualquer membro pode', () => {
  it('ver a campanha, os membros e marcar presença', async () => {
    const s = montar();
    await expect(s.get('c1', 'tiago')).resolves.toMatchObject({ role: 'jogador' });
    await expect(s.members('c1', 'tiago')).resolves.toEqual([]);
    await expect(s.setAttendance('s1', 'tiago', 'vou')).resolves.toMatchObject({ status: 'vou' });
  });
  it('sair da campanha (o jogador sai sozinho, o mestre não pode)', async () => {
    const s = montar();
    await expect(s.removeMember('c1', 'tiago', 'tiago')).resolves.toBeUndefined();
    await expect(s.removeMember('c1', 'rita', 'rita')).rejects.toMatchObject({ status: 400 });
  });
  it('quem não é membro não vê nada', async () => {
    const s = montar();
    await expect(s.get('c1', 'ze')).rejects.toMatchObject({ status: 403 });
    await expect(s.members('c1', 'ze')).rejects.toMatchObject({ status: 403 });
  });
});

describe('eventos para os outros serviços', () => {
  it('eliminar a campanha e tirar um jogador avisam (as fichas deixam a campanha)', async () => {
    const s = montar();
    publicar.mockClear();
    await s.removeMember('c1', 'ana', 'rita');
    expect(publicar).toHaveBeenCalledWith('membro.removido', { campaignId: 'c1', userId: 'ana' });
    await s.removeMember('c1', 'tiago', 'tiago');
    expect(publicar).toHaveBeenCalledWith('membro.removido', { campaignId: 'c1', userId: 'tiago' });
    await s.remove('c1', 'rita');
    expect(publicar).toHaveBeenCalledWith('campanha.eliminada', { campaignId: 'c1' });
  });
});
