import { describe, expect, it, vi } from 'vitest';
import { campaignPatch } from '../src/controllers/campaignController.js';
import { createCampaignService } from '../src/services/campaignService.js';

describe('sessão zero: validação', () => {
  const ok = (sessaoZero) => campaignPatch.safeParse({ sessaoZero }).success;
  it('aceita a checklist e os textos combinados', () => {
    expect(ok({ feitos: ['tom', 'limites'], tom: 'Horror sugerido, sem gore.', limites: 'Nada de aranhas.', frequencia: 'Sextas, 21h', notas: '' })).toBe(true);
    expect(ok({})).toBe(true);
  });
  it('limita o tamanho e o número de itens', () => {
    expect(ok({ feitos: Array.from({ length: 31 }, (_, i) => `i${i}`) })).toBe(false);
    expect(ok({ feitos: ['x'.repeat(41)] })).toBe(false);
    expect(ok({ tom: 'x'.repeat(501) })).toBe(false);
    expect(ok({ limites: 'x'.repeat(1001) })).toBe(false);
    expect(ok({ notas: 'x'.repeat(2001) })).toBe(false);
  });
  it('não aceita campos desconhecidos', () => {
    expect(campaignPatch.safeParse({ sessaoZero: { html: '<script>' } }).data?.sessaoZero).toEqual({});
  });
});

describe('sessão zero: permissões', () => {
  it('só o mestre a edita', async () => {
    const camps = new Map([['c1', { id: 'c1' }]]);
    const role = { rita: 'mestre', tiago: 'jogador' };
    const campaigns = {
      getRole: async (_c, u) => role[u] ?? null,
      update: vi.fn(async (id, d) => ({ ...camps.get(id), ...d })),
      findById: async (id) => camps.get(id),
    };
    const s = createCampaignService({ campaigns, sessions: {}, notes: {}, events: { publish: vi.fn() } });
    await expect(s.update('c1', 'tiago', { sessaoZero: { feitos: ['tom'] } })).rejects.toMatchObject({ status: 403 });
    const r = await s.update('c1', 'rita', { sessaoZero: { feitos: ['tom'] } });
    expect(r.sessaoZero).toEqual({ feitos: ['tom'] });
  });
});

describe('capa', () => {
  it('null tira a capa; ausente não mexe; javascript: é recusado', () => {
    expect(campaignPatch.safeParse({ coverUrl: null }).data).toEqual({ coverUrl: null });
    expect(campaignPatch.safeParse({}).data).toEqual({});
    expect(campaignPatch.safeParse({ coverUrl: 'javascript:alert(1)' }).success).toBe(false);
  });
});
