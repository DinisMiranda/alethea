import { describe, expect, it } from 'vitest';
import { grelhaHome, notasPorCampanha, porLer, proximaDaMesa } from './home';
import type { Campaign, Note } from './types';

const nota = (id: string, updatedAt: string, sessionId: string | null = null, campaignId: string | null = 'k'): Note =>
  ({ id, title: id, body: '', campaignId, createdAt: updatedAt, updatedAt, sessionId });

describe('porLer', () => {
  it('conta os avisos sem readAt', () => {
    expect(porLer([{ readAt: null }, { readAt: '2026-12-01' }, {}])).toBe(2);
    expect(porLer(undefined)).toBe(0);
  });
});

describe('notasPorCampanha', () => {
  it('dá a nota de sessão mais recente de cada campanha', () => {
    const m = notasPorCampanha([
      nota('a1', '2026-12-01T10:00:00Z', 's1', 'A'),
      nota('a2', '2026-12-09T10:00:00Z', 's2', 'A'),
      nota('b1', '2026-12-05T10:00:00Z', 's3', 'B'),
    ]);
    expect(m.get('A')?.id).toBe('a2');
    expect(m.get('B')?.id).toBe('b1');
  });
  it('uma nota de sessão ganha a uma nota solta mais recente', () => {
    const m = notasPorCampanha([nota('solta', '2026-12-12T10:00:00Z', null, 'A'), nota('sessao', '2026-12-02T10:00:00Z', 's1', 'A')]);
    expect(m.get('A')?.id).toBe('sessao');
  });
  it('sem notas de sessão (campanha ainda sem sessões), fica a nota mais recente da campanha', () => {
    const m = notasPorCampanha([nota('x', '2026-12-01T10:00:00Z', null, 'A'), nota('y', '2026-12-09T10:00:00Z', null, 'A')]);
    expect(m.get('A')?.id).toBe('y');
  });
  it('ignora notas sem campanha', () => {
    expect(notasPorCampanha([nota('y', '2026-12-09T10:00:00Z', 's1', null)]).size).toBe(0);
    expect(notasPorCampanha(undefined).size).toBe(0);
  });
});

describe('grelhaHome', () => {
  it('PC largo: 3 arcos de 289 numa linha e 6 personagens', () => {
    const g = grelhaHome(986, 5, 9);
    expect(g).toMatchObject({ colunas: 3, arco: 289, campanhas: 3, personagens: 6 });
    expect(g.nota).toBe(284);
  });
  it('PC de 1024: os arcos encolhem para caber 3', () => {
    expect(grelhaHome(874, 3, 2)).toMatchObject({ colunas: 3, arco: 275, campanhas: 3, personagens: 2 });
  });
  it('iPad: 2 colunas e até 4 campanhas', () => {
    expect(grelhaHome(670, 5, 9)).toMatchObject({ colunas: 2, arco: 289, campanhas: 4, personagens: 4 });
  });
  it('sem campanhas nem personagens não mostra nenhuma', () => {
    expect(grelhaHome(986, 0, 0)).toMatchObject({ campanhas: 0, personagens: 0 });
  });
  it('passa a 2 colunas quando cabem dois arcos de 240', () => {
    expect(grelhaHome(503, 2, 0).colunas).toBe(1);
    expect(grelhaHome(504, 2, 0)).toMatchObject({ colunas: 2, arco: 240 });
  });
  it('janela estreita: uma coluna (fica o carrossel)', () => {
    expect(grelhaHome(480, 5, 1).colunas).toBe(1);
  });
});

describe('proximaDaMesa', () => {
  const agora = new Date('2026-12-15T12:00:00Z');
  const camp = (id: string, status: Campaign['status'] = 'ativa') => ({ id, name: id, system: 'D&D 5e', status, joinCode: 'ABC123', ownerId: 'u' }) satisfies Campaign;
  const sessao = (campaignId: string, scheduledAt: string) => ({ id: scheduledAt, campaignId, title: 'S', scheduledAt });
  it('escolhe a sessão mais próxima entre todas as mesas', () => {
    const r = proximaDaMesa([camp('A'), camp('B')], [[sessao('A', '2026-12-20T21:00:00Z')], [sessao('B', '2026-12-01T21:00:00Z'), sessao('B', '2026-12-17T21:00:00Z')]], agora);
    expect(r?.campanha.id).toBe('B');
    expect(r?.sessao.scheduledAt).toBe('2026-12-17T21:00:00Z');
  });
  it('ignora campanhas terminadas e espera por todas as sessões', () => {
    expect(proximaDaMesa([camp('A', 'terminada')], [[sessao('A', '2026-12-20T21:00:00Z')]], agora)).toBeUndefined();
    expect(proximaDaMesa([camp('A')], null, agora)).toBeUndefined();
  });
});
