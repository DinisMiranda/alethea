import { describe, expect, it, vi } from 'vitest';
import { registoBody, registoPatch, sessionPatch } from '../src/controllers/campaignController.js';
import { createCampaignService } from '../src/services/campaignService.js';

function montar() {
  const papeis = { rita: 'mestre', tiago: 'jogador' };
  const registos = [
    { id: 'r1', campaignId: 'c1', tipo: 'npc', nome: 'Padre Anselmo', visivel: true },
    { id: 'r2', campaignId: 'c1', tipo: 'local', nome: 'Cripta', visivel: false },
  ];
  const diario = {
    list: vi.fn(async (c, soVisiveis) => registos.filter((r) => r.campaignId === c && (r.visivel || !soVisiveis))),
    create: vi.fn(async (c, d) => ({ id: 'r3', campaignId: c, ...d })),
    update: vi.fn(async (c, id, d) => { const r = registos.find((x) => x.id === id && x.campaignId === c); return r ? { ...r, ...d } : null; }),
    remove: vi.fn(async (c, id) => registos.some((x) => x.id === id && x.campaignId === c)),
  };
  const campaigns = { findById: async (id) => (['c1', 'c2'].includes(id) ? { id } : null), getRole: async (_c, u) => papeis[u] ?? null };
  const sessions = { findById: async () => ({ id: 's1', campaignId: 'c1' }), update: vi.fn(async (id, d) => ({ id, ...d })) };
  return { diario, sessions, s: createCampaignService({ campaigns, sessions, notes: {}, diario, events: { publish: vi.fn() } }) };
}

describe('diário: validação', () => {
  it('aceita NPCs e locais e recusa outros tipos e textos longos', () => {
    expect(registoBody.safeParse({ tipo: 'npc', nome: 'Padre Anselmo' }).success).toBe(true);
    expect(registoBody.safeParse({ tipo: 'monstro', nome: 'X' }).success).toBe(false);
    expect(registoBody.safeParse({ tipo: 'local', nome: '  ' }).success).toBe(false);
    expect(registoBody.safeParse({ tipo: 'local', nome: 'X', descricao: 'x'.repeat(2001) }).success).toBe(false);
  });
  it('o tipo não muda depois de criado', () => {
    expect(registoPatch.parse({ tipo: 'local', visivel: false })).toEqual({ visivel: false });
  });
  it('o resumo da sessão pode ficar vazio, mas tem limite', () => {
    expect(sessionPatch.parse({ resumo: '' })).toEqual({ resumo: '' });
    expect(sessionPatch.safeParse({ resumo: 'x'.repeat(5001) }).success).toBe(false);
  });
});

describe('diário: permissões', () => {
  it('o mestre vê tudo; o jogador só o que foi revelado; quem é de fora não vê nada', async () => {
    const { s } = montar();
    expect((await s.listDiario('c1', 'rita')).map((r) => r.id)).toEqual(['r1', 'r2']);
    expect((await s.listDiario('c1', 'tiago')).map((r) => r.id)).toEqual(['r1']);
    await expect(s.listDiario('c1', 'ze')).rejects.toMatchObject({ status: 403 });
  });
  it('só o mestre escreve, edita e apaga', async () => {
    const { s, diario } = montar();
    await expect(s.createRegisto('c1', 'tiago', { tipo: 'npc', nome: 'X' })).rejects.toMatchObject({ status: 403 });
    await expect(s.updateRegisto('c1', 'r1', 'tiago', { nome: 'X' })).rejects.toMatchObject({ status: 403 });
    await expect(s.removeRegisto('c1', 'r1', 'tiago')).rejects.toMatchObject({ status: 403 });
    expect(diario.create).not.toHaveBeenCalled();
    expect(diario.remove).not.toHaveBeenCalled();
    await expect(s.updateRegisto('c1', 'r2', 'rita', { visivel: true })).resolves.toMatchObject({ visivel: true });
    await expect(s.removeRegisto('c1', 'r1', 'rita')).resolves.toBeUndefined();
  });
  it('um registo de outra campanha dá 404', async () => {
    const { s } = montar();
    await expect(s.updateRegisto('c2', 'r1', 'rita', { nome: 'X' })).rejects.toMatchObject({ status: 404 });
    await expect(s.removeRegisto('c2', 'r1', 'rita')).rejects.toMatchObject({ status: 404 });
  });
  it('só o mestre escreve o resumo da sessão', async () => {
    const { s, sessions } = montar();
    await expect(s.updateSession('s1', 'tiago', { resumo: 'X' })).rejects.toMatchObject({ status: 403 });
    await expect(s.updateSession('s1', 'rita', { resumo: 'Chegaram à vila.' })).resolves.toMatchObject({ resumo: 'Chegaram à vila.' });
    expect(sessions.update).toHaveBeenCalledTimes(1);
  });
});
