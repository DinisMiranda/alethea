import { describe, expect, it } from 'vitest';
import { notasPorCampanha, porLer } from './home';
import type { Note } from './types';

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
