import { describe, expect, it } from 'vitest';
import { MODELOS, problemasAtributos, problemasPericias, recursosIniciais } from './regras';

const atributos = { FOR: 4, DES: 3, VIG: 3, CAR: 3, MAN: 2, AUT: 2, INT: 2, RAC: 2, DET: 1 };

describe('Vampiro V5: regras de criação', () => {
  it('atributos: um a 4, três a 3, quatro a 2 e um a 1', () => {
    expect(problemasAtributos(atributos)).toEqual([]);
    expect(problemasAtributos({ ...atributos, DET: 2 }).length).toBeGreaterThan(0);
    expect(problemasAtributos({ ...atributos, FOR: 5, DES: 2 }).length).toBeGreaterThan(0);
  });
  it('perícias seguem um dos três modelos', () => {
    expect(Object.keys(MODELOS)).toEqual(['pau', 'equilibrado', 'especialista']);
    const equilibrado = { Atletismo: 3, Briga: 3, Furtividade: 3, Etiqueta: 2, Intuição: 2, Manha: 2, Lábia: 2, Ocultismo: 2,
      Condução: 1, Furto: 1, Liderança: 1, Persuasão: 1, Erudição: 1, Prontidão: 1, Medicina: 1 };
    expect(problemasPericias('equilibrado', equilibrado)).toEqual([]);
    expect(problemasPericias('especialista', equilibrado).length).toBeGreaterThan(0);
    expect(problemasPericias('equilibrado', { ...equilibrado, Medicina: 0 }).length).toBeGreaterThan(0);
  });
  it('recursos: Vitalidade = Vigor + 3, Vontade = Autocontrolo + Determinação, Humanidade 7, Fome 1', () => {
    expect(recursosIniciais(atributos, 'neonato')).toEqual({
      vitalidade: { atual: 6, maximo: 6 }, vontade: { atual: 3, maximo: 3 }, fome: { atual: 1, maximo: 5 },
      humanidade: { atual: 7, maximo: 10 }, potencia: { atual: 1, maximo: 10 },
    });
    expect(recursosIniciais(atributos, 'cria').potencia.atual).toBe(0);
    expect(recursosIniciais(atributos, 'ancilla').potencia.atual).toBe(2);
  });
});
