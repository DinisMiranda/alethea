import { describe, expect, it, vi } from 'vitest';
import { createCampaignService, newJoinCode } from '../src/services/campaignService.js';

function memory() {
  const camps = new Map();
  const members = [];
  const campaigns = {
    create: async (d) => { const c = { id: `c${camps.size + 1}`, ...d }; camps.set(c.id, c); members.push({ campaignId: c.id, userId: d.ownerId, role: 'mestre', username: d.ownerUsername }); return c; },
    findById: async (id) => camps.get(id) ?? null,
    findByJoinCode: async (code) => [...camps.values()].find((c) => c.joinCode === code) ?? null,
    getRole: async (cid, uid) => members.find((m) => m.campaignId === cid && m.userId === uid)?.role ?? null,
    addMember: async (cid, uid, role, username) => { members.push({ campaignId: cid, userId: uid, role, username }); },
    listMembers: async (cid) => members.filter((m) => m.campaignId === cid),
  };
  const sessions = { create: async (cid, d) => ({ id: 's1', campaignId: cid, ...d }) };
  return { campaigns, sessions, notes: {} };
}

describe('campaignService', () => {
  it('gera códigos de 6 caracteres sem letras ambíguas', () => {
    const code = newJoinCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  it('quem cria fica mestre e um jogador entra pelo código', async () => {
    const s = createCampaignService({ ...memory(), events: { publish: vi.fn() } });
    const c = await s.create('rita', { name: 'A última profecia', system: 'Ordem Paranormal' });
    await s.join('tiago', c.joinCode.toLowerCase());
    const full = await s.get(c.id, 'tiago');
    expect(full.role).toBe('jogador');
    expect(full.members).toHaveLength(2);
  });

  it('guarda as regras da casa e o nome de quem entra', async () => {
    const s = createCampaignService({ ...memory(), events: { publish: vi.fn() } });
    const rules = [{ texto: 'Crítico com dano máximo', ativa: true }];
    const c = await s.create('rita', { name: 'Mesa', system: 'D&D 5e', houseRules: rules }, 'rita.m');
    await s.join('tiago', c.joinCode, 'tiago.rola');
    const full = await s.get(c.id, 'rita');
    expect(full.houseRules).toEqual(rules);
    expect(full.members.map((m) => m.username)).toEqual(['rita.m', 'tiago.rola']);
  });

  it('quando a conta do mestre desaparece, avisa que as campanhas dele também', async () => {
    const events = { publish: vi.fn() };
    const removeUserEverywhere = vi.fn(async () => ['c1', 'c2']);
    const s = createCampaignService({ campaigns: { removeUserEverywhere }, events });
    await s.onUserDeleted('rita');
    expect(removeUserEverywhere).toHaveBeenCalledWith('rita');
    expect(events.publish.mock.calls).toEqual([['campanha.eliminada', { campaignId: 'c1' }], ['campanha.eliminada', { campaignId: 'c2' }]]);
  });

  it('só o mestre agenda sessões, e isso publica sessao.agendada', async () => {
    const events = { publish: vi.fn() };
    const s = createCampaignService({ ...memory(), events });
    const c = await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    await s.join('tiago', c.joinCode);
    await expect(s.createSession(c.id, 'tiago', { title: 'Sessão 1', scheduledAt: '2026-12-12T21:00:00Z' })).rejects.toMatchObject({ status: 403 });
    await s.createSession(c.id, 'rita', { title: 'Sessão 1', scheduledAt: '2026-12-12T21:00:00Z' });
    expect(events.publish).toHaveBeenCalledWith('sessao.agendada', expect.objectContaining({ campaignId: c.id }));
  });

  it('convite falha com 404 se o Auth não conhecer o utilizador', async () => {
    const http = vi.fn().mockResolvedValue({ status: 404, body: null });
    const s = createCampaignService({ ...memory(), http, events: { publish: vi.fn() } });
    const c = await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    await expect(s.invite(c.id, 'rita', 'fantasma', 'tok')).rejects.toMatchObject({ status: 404 });
  });
});

describe('notas ligadas a sessões', () => {
  function setup() {
    const m = memory();
    const guardadas = [];
    m.sessions = {
      ...m.sessions,
      findById: async (id) => ({ s1: { id: 's1', campaignId: 'c1' }, s2: { id: 's2', campaignId: 'c2' } })[id] ?? null,
    };
    m.notes = {
      create: async (uid, d) => { const n = { id: 'n1', ownerId: uid, ...d }; guardadas.push(n); return n; },
      findById: async (id) => guardadas.find((n) => n.id === id) ?? null,
      update: async (id, d) => ({ ...guardadas.find((n) => n.id === id), ...d }),
    };
    const s = createCampaignService({ ...m, events: { publish: vi.fn() } });
    return { s, m };
  }

  it('aceita uma sessão da mesma campanha', async () => {
    const { s } = setup();
    await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    const n = await s.createNote('rita', { title: 'Pistas', campaignId: 'c1', sessionId: 's1' });
    expect(n.sessionId).toBe('s1');
  });

  it('recusa sessão sem campanha (400), de outra campanha (400) e inexistente (404)', async () => {
    const { s } = setup();
    await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    await expect(s.createNote('rita', { title: 'x', sessionId: 's1' })).rejects.toMatchObject({ status: 400 });
    await expect(s.createNote('rita', { title: 'x', campaignId: 'c1', sessionId: 's2' })).rejects.toMatchObject({ status: 400 });
    await expect(s.createNote('rita', { title: 'x', campaignId: 'c1', sessionId: 'zz' })).rejects.toMatchObject({ status: 404 });
  });

  it('ao editar, valida contra a campanha da nota e deixa desligar a sessão com null', async () => {
    const { s } = setup();
    await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    await s.createNote('rita', { title: 'Pistas', campaignId: 'c1' });
    await expect(s.updateNote('n1', 'rita', { sessionId: 's2' })).rejects.toMatchObject({ status: 400 });
    expect((await s.updateNote('n1', 'rita', { sessionId: 's1' })).sessionId).toBe('s1');
    expect((await s.updateNote('n1', 'rita', { sessionId: null })).sessionId).toBeNull();
  });

  it('quem já não é membro da campanha não liga a nota a uma sessão', async () => {
    const { s, m } = setup();
    await s.create('rita', { name: 'Mesa', system: 'D&D 5e' });
    await s.createNote('rita', { title: 'Pistas', campaignId: 'c1' });
    m.campaigns.getRole = async () => null; // a Rita saiu da campanha
    await expect(s.updateNote('n1', 'rita', { sessionId: 's1' })).rejects.toMatchObject({ status: 403 });
  });
});
