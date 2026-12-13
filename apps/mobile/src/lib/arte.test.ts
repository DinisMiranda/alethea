import { describe, expect, it } from 'vitest';
import { lerArte, refArte } from './arte';

describe('referências à arte da app', () => {
  it('lê alethea://tipo/id', () => {
    expect(lerArte('alethea://retratos/ocultista')).toEqual({ tipo: 'retratos', id: 'ocultista' });
    expect(lerArte('alethea://capas/floresta-sombria')).toEqual({ tipo: 'capas', id: 'floresta-sombria' });
  });
  it('não é arte da app: http, vazio, tipos desconhecidos ou ids estranhos', () => {
    expect(lerArte('https://x.pt/a.png')).toBeNull();
    expect(lerArte(undefined)).toBeNull();
    expect(lerArte('alethea://outra/x')).toBeNull();
    expect(lerArte('alethea://retratos/../x')).toBeNull();
  });
  it('constrói a referência', () => {
    expect(refArte('capas', 'deserto')).toBe('alethea://capas/deserto');
  });
});
