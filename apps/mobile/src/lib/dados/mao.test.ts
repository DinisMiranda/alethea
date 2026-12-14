import { describe, expect, it } from 'vitest';
import type { Roll } from '../types';
import { chipsDoRoll, dadosDoRoll, descartados, planoDaExpressao, planoDoTeste, rotulo, valorDaFace } from './mao';

const roll = (terms: NonNullable<Roll['detail']['terms']>, resultado?: Roll['detail']['resultado']): Roll => ({
  id: 'r', username: 'u', label: null, expression: 'x', total: 0, createdAt: '', detail: { terms, ...(resultado ? { resultado } : {}) },
});

describe('do resultado do servidor para dados na mesa', () => {
  it('um dado por valor; com kh, o que não fica é descartado', () => {
    const r = roll([
      { expression: '2d20kh1', sign: 1, rolls: [7, 14], kept: [14], value: 14 },
      { expression: '+5', sign: 1, rolls: [], kept: [], value: 5 },
    ]);
    expect(dadosDoRoll(r)).toEqual([
      { tipo: 'd20', variante: 'normal', cor: 'osso', valor: 7, descartado: true },
      { tipo: 'd20', variante: 'normal', cor: 'osso', valor: 14, descartado: false },
    ]);
  });

  it('com valores repetidos só descarta os que sobram', () => {
    expect(descartados({ rolls: [5, 5, 2], kept: [5, 5] })).toEqual([false, false, true]);
    // Sem keep o serviço devolve kept = rolls: nada é descartado.
    expect(descartados({ rolls: [3, 4], kept: [3, 4] })).toEqual([false, false]);
  });

  it('Vampiro: o termo "fome" dá dados vermelhos, no fim', () => {
    const r = roll([
      { expression: '3d10', sign: 1, rolls: [9, 6, 2], kept: [9, 6, 2], value: 2 },
      { expression: '2d10 fome', sign: 1, rolls: [1, 7], kept: [1, 7], value: 0 },
    ], { modo: 'pool', fome: [1, 7] });
    const d = dadosDoRoll(r);
    expect(d.map((x) => x.cor)).toEqual(['osso', 'osso', 'osso', 'fome', 'fome']);
    expect(d.map((x) => x.valor)).toEqual([9, 6, 2, 1, 7]);
  });

  it('um d100 livre são dois d10: dezenas e unidades', () => {
    const r = roll([{ expression: '1d100', sign: 1, rolls: [47], kept: [47], value: 47 }]);
    expect(dadosDoRoll(r)).toEqual([
      { tipo: 'd10', variante: 'dezenas', cor: 'osso', valor: 47, descartado: false },
      { tipo: 'd10', variante: 'unidades', cor: 'osso', valor: 47, descartado: false },
    ]);
  });

  it('Call of Cthulhu com bónus: um d10 de unidades e uma dezena por valor, a pior descartada', () => {
    const r = roll([{ expression: '1d100', sign: 1, rolls: [73, 23], kept: [23], value: 23 }], { modo: 'd100', alvo: 50 });
    expect(dadosDoRoll(r)).toEqual([
      { tipo: 'd10', variante: 'unidades', cor: 'osso', valor: 3, descartado: false },
      { tipo: 'd10', variante: 'dezenas', cor: 'osso', valor: 73, descartado: true },
      { tipo: 'd10', variante: 'dezenas', cor: 'osso', valor: 23, descartado: false },
    ]);
  });

  it('d2 e d3 não têm sólido: ficam só no texto', () => {
    expect(dadosDoRoll(roll([{ expression: '1d3', sign: 1, rolls: [2], kept: [2], value: 2 }]))).toEqual([]);
  });

  it('chips da placa: um por dado, constantes em texto', () => {
    const r = roll([
      { expression: '2d20kh1', sign: 1, rolls: [7, 14], kept: [14], value: 14 },
      { expression: '-1', sign: -1, rolls: [], kept: [], value: 1 },
    ]);
    expect(chipsDoRoll(r)).toEqual([
      { texto: '7', fora: true, fome: false, dez: false },
      { texto: '14', fora: false, fome: false, dez: false },
      { texto: '−1', constante: true },
    ]);
  });
});

describe('faces e rótulos', () => {
  it('no d100 o 0 é a face 10, e 100 são dois zeros', () => {
    expect(valorDaFace('dezenas', 47)).toBe(4);
    expect(valorDaFace('unidades', 47)).toBe(7);
    expect(valorDaFace('dezenas', 5)).toBe(10);
    expect(valorDaFace('unidades', 100)).toBe(10);
    expect(valorDaFace('dezenas', 100)).toBe(10);
    expect(valorDaFace('normal', 10)).toBe(10);
  });

  it('rótulos: dezenas 00–90, unidades 0–9, normal 1–N', () => {
    expect(rotulo('dezenas', 10)).toBe('00');
    expect(rotulo('dezenas', 4)).toBe('40');
    expect(rotulo('unidades', 10)).toBe('0');
    expect(rotulo('normal', 10)).toBe('10');
  });
});

describe('a mão antes de lançar', () => {
  it('lê os dados da expressão (d100 são dois d10); com erro não há plano', () => {
    expect(planoDaExpressao('2d6+1d100+3')?.map((d) => `${d.tipo}:${d.variante}`)).toEqual(['d6:normal', 'd6:normal', 'd10:dezenas', 'd10:unidades']);
    expect(planoDaExpressao('1d7')).toBeNull();
    expect(planoDaExpressao('')).toEqual([]);
    // d2 e d3 são válidos mas não têm sólido: a mão 3D fica vazia (o ecrã lança-os sem 3D).
    expect(planoDaExpressao('1d3+2')).toEqual([]);
  });

  it('testes da ficha: o que cada sistema vai lançar', () => {
    expect(planoDoTeste('d20', { vantagem: 'vantagem' })).toHaveLength(2);
    expect(planoDoTeste('d20', {})).toHaveLength(1);
    expect(planoDoTeste('ordem', { valor: 3 })).toHaveLength(3);
    expect(planoDoTeste('ordem', { valor: 0 })).toHaveLength(2);
    const pool = planoDoTeste('pool', { valor: 3, bonus: 2, fome: 2 });
    expect(pool.map((d) => d.cor)).toEqual(['osso', 'osso', 'osso', 'fome', 'fome']);
    expect(planoDoTeste('2d6', {}).map((d) => d.tipo)).toEqual(['d6', 'd6']);
    expect(planoDoTeste('d100', { dadosBonus: -2 }).map((d) => d.variante)).toEqual(['unidades', 'dezenas', 'dezenas', 'dezenas']);
  });
});
