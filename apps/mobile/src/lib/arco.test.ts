import { describe, expect, it } from 'vitest';
import { posicoesArco } from './arco';

describe('posicoesArco', () => {
  it('distribui os dados num arco simétrico por cima do centro', () => {
    const p = posicoesArco(5, 100);
    expect(p).toHaveLength(5);
    // o do meio fica a direito por cima
    expect(p[2].x).toBeCloseTo(0);
    expect(p[2].y).toBeCloseTo(-100);
    // as pontas ficam simétricas
    expect(p[0].x).toBeCloseTo(-p[4].x);
    expect(p[0].y).toBeCloseTo(p[4].y);
    // todos por cima do centro (y negativo é para cima)
    expect(p.every((q) => q.y < 0)).toBe(true);
  });

  it('com um só dado fica a direito por cima', () => {
    expect(posicoesArco(1, 50)[0]).toEqual({ x: 0, y: -50 });
  });
});
