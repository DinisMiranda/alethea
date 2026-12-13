import { describe, expect, it } from 'vitest';
import { percentagem } from './numeros';

describe('percentagem', () => {
  it('calcula e arredonda', () => {
    expect(percentagem(14, 18)).toBe(78);
    expect(percentagem(18, 18)).toBe(100);
  });
  it('fica entre 0 e 100 e aguenta máximos inválidos', () => {
    expect(percentagem(30, 18)).toBe(100);
    expect(percentagem(-2, 18)).toBe(0);
    expect(percentagem(5, 0)).toBe(0);
    expect(percentagem(Number.NaN, 10)).toBe(0);
  });
});
