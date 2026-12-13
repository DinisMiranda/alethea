import { describe, expect, it } from 'vitest';
import { DND5E } from './catalogo';
import { custoCompra, MATRIZ_PADRAO, modificador, problemasAumentos, problemasAtributos, proficiencia, pvIniciais } from './regras';

describe('D&D 5e: regras de criação', () => {
  it('modificador = (pontuação − 10) ÷ 2, para baixo', () => {
    expect([1, 8, 9, 10, 11, 15, 16, 20].map(modificador)).toEqual([-5, -1, -1, 0, 0, 2, 3, 5]);
  });
  it('proficiência sobe a cada quatro níveis', () => {
    expect([1, 4, 5, 9, 13, 17, 20].map(proficiencia)).toEqual([2, 2, 3, 4, 5, 6, 6]);
  });
  it('PV no nível 1 = dado de vida máximo + mod. CON (mínimo 1)', () => {
    expect(pvIniciais(12, 14)).toBe(14);
    expect(pvIniciais(6, 8)).toBe(5);
    expect(pvIniciais(6, 1)).toBe(1);
  });
  it('compra por pontos: 27 pontos, entre 8 e 15', () => {
    expect(custoCompra({ FOR: 15, DES: 15, CON: 15, INT: 8, SAB: 8, CAR: 8 })).toBe(27);
    expect(custoCompra({ FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8 })).toBe(0);
    expect(custoCompra({ FOR: 14, DES: 13, CON: 12, INT: 10, SAB: 10, CAR: 8 })).toBe(7 + 5 + 4 + 2 + 2);
  });
  it('a matriz padrão tem de ser usada toda, sem repetir', () => {
    const ok = { FOR: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 };
    expect(problemasAtributos('matriz', ok)).toEqual([]);
    expect(problemasAtributos('matriz', { ...ok, CAR: 15 }).length).toBeGreaterThan(0);
    expect(MATRIZ_PADRAO).toEqual([15, 14, 13, 12, 10, 8]);
  });
  it('compra acima de 27 ou fora de 8–15 tem problemas', () => {
    expect(problemasAtributos('compra', { FOR: 15, DES: 15, CON: 15, INT: 15, SAB: 8, CAR: 8 }).length).toBeGreaterThan(0);
    expect(problemasAtributos('compra', { FOR: 16, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8 }).length).toBeGreaterThan(0);
  });
  it('aumentos do antecedente: +2/+1 ou +1/+1/+1, só nos atributos dele, sem passar de 20', () => {
    const soldado = DND5E.escolhas.find((e) => e.id === 'antecedente')!.opcoes.find((o) => o.id === 'soldado')!;
    const base = { FOR: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 };
    expect(problemasAumentos(soldado, { FOR: 2, CON: 1 }, base)).toEqual([]);
    expect(problemasAumentos(soldado, { FOR: 1, DES: 1, CON: 1 }, base)).toEqual([]);
    expect(problemasAumentos(soldado, { INT: 2, CON: 1 }, base).length).toBeGreaterThan(0);
    expect(problemasAumentos(soldado, { FOR: 3 }, base).length).toBeGreaterThan(0);
    expect(problemasAumentos(soldado, { FOR: 2, CON: 1 }, { ...base, FOR: 19 }).length).toBeGreaterThan(0);
  });
});
