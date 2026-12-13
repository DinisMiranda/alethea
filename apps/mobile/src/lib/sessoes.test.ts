import { describe, expect, it } from 'vitest';
import { ordenarSessoes } from './sessoes';

const s = (id: string, scheduledAt: string, createdAt = scheduledAt) => ({ id, campaignId: 'k', title: id, scheduledAt, createdAt });

describe('ordenarSessoes', () => {
  it('ordena pela data marcada e desempata como o servidor (criação, depois id)', () => {
    const lista = [s('c', '2026-12-10'), s('b', '2026-12-01', '2026-11-02'), s('a', '2026-12-01', '2026-11-01')];
    expect(ordenarSessoes(lista).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(ordenarSessoes([s('z', '2026-12-01', '2026-11-01'), s('y', '2026-12-01', '2026-11-01')]).map((x) => x.id)).toEqual(['y', 'z']);
  });
});
