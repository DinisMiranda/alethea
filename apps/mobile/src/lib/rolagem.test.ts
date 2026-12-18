import { describe, expect, it } from 'vitest';
import { indiceAtivo, indiceDe } from './rolagem';

describe('indiceDe', () => {
  it('arredonda para a página mais próxima', () => {
    expect(indiceDe(0, 300, 3)).toBe(0);
    expect(indiceDe(160, 300, 3)).toBe(1);
    expect(indiceDe(590, 300, 3)).toBe(2);
  });
  it('não sai do intervalo (bounce do iOS, largura 0)', () => {
    expect(indiceDe(-40, 300, 3)).toBe(0);
    expect(indiceDe(5000, 300, 3)).toBe(2);
    expect(indiceDe(100, 0, 3)).toBe(0);
  });
});

describe('indiceAtivo', () => {
  it('fica dentro da lista quando ela encolhe', () => {
    expect(indiceAtivo(2, 2)).toBe(1);
    expect(indiceAtivo(5, 1)).toBe(0);
    expect(indiceAtivo(1, 3)).toBe(1);
  });
  it('sem cartões ou com índice negativo dá 0', () => {
    expect(indiceAtivo(3, 0)).toBe(0);
    expect(indiceAtivo(-1, 3)).toBe(0);
  });
});
