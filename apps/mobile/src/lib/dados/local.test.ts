import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { grauD100, grauD20, lancarExpressao, lancarLocal } from './local';

/** Devolve as faces pedidas, por ordem, num dado de `lados` (começado em `min`). */
const faces = (lados: number, valores: number[], min = 1) => { let i = 0; return () => (valores[i++] - min + 0.5) / lados; };
const ficha = (system: string, attributes: Record<string, number>, bonus = 0, fome = 0): Character => ({
  id: 'c1', name: 'X', system, attributes, resources: { fome: { atual: fome, maximo: 5 } },
  skills: [{ nome: 'Luta', atributo: 'FOR', bonus, treinada: true }], rituals: [], weapons: [],
});
const teste = { characterId: 'c1', attribute: 'FOR', skill: 'Luta' };

describe('lançamentos sem ligação', () => {
  it('soma termos, com sinal e com os dados que ficam', () => {
    const r = lancarExpressao('2d20kh1 + 5 - 1', faces(20, [7, 14]));
    expect(r).toMatchObject({ expression: '2d20kh1+5-1', total: 18 });
    expect(r.terms[0]).toMatchObject({ rolls: [7, 14], kept: [14], value: 14 });
  });
  it('recusa o que o servidor recusa', () => {
    for (const e of ['', '1d7', '101d6', '2d20kh3', '2d6 abc']) expect(() => lancarExpressao(e)).toThrow();
  });
  it('fica sempre dentro das faces do dado', () => {
    const { rolls } = lancarExpressao('100d4').terms[0];
    expect(rolls.every((v) => v >= 1 && v <= 4)).toBe(true);
  });
  it('D&D: usa o modificador da pontuação, a perícia e a CD', () => {
    const r = lancarLocal({ ...teste, difficulty: 15 }, { ficha: ficha('D&D 5e', { FOR: 7 }, 4), username: 'eu', rnd: faces(20, [13]) });
    expect(r).toMatchObject({ expression: '1d20+2', total: 15, label: 'Luta', local: true });
    expect(r.detail.resultado).toEqual({ modo: 'd20', natural: 13, alvo: 15, grau: 'sucesso' });
  });
  it('Ordem: atributo 0 lança 2d20 e fica o menor', () => {
    const r = lancarLocal(teste, { ficha: ficha('Ordem Paranormal', { FOR: 0 }, 5), username: 'eu', rnd: faces(20, [18, 3]) });
    expect(r).toMatchObject({ expression: '2d20kl1+5', total: 8 });
  });
  it('Cthulhu: dado de bónus fica com a melhor dezena e 00+0 vale 100', () => {
    const f = ficha('Call of Cthulhu 7e', { FOR: 50 }, 60);
    expect(lancarLocal({ ...teste, bonusDice: 1 }, { ficha: f, username: 'eu', rnd: faces(10, [5, 7, 2], 0) })).toMatchObject({ total: 25, detail: { resultado: { alvo: 60, grau: 'dificil' } } });
    expect(lancarLocal(teste, { ficha: f, username: 'eu', rnd: faces(10, [0, 0], 0) })).toMatchObject({ total: 100, detail: { resultado: { grau: 'desastre' } } });
  });
  it('Vampiro: pares de 10 valem mais dois e um 10 de Fome confunde o crítico', () => {
    const r = lancarLocal({ ...teste, difficulty: 2 }, { ficha: ficha('Vampiro: A Máscara 5e', { FOR: 2 }, 1, 1), username: 'eu', rnd: faces(10, [10, 10, 3]) });
    expect(r).toMatchObject({ total: 4, detail: { resultado: { grau: 'critico_confuso', fome: [10] } } });
    const f = lancarLocal({ ...teste, difficulty: 2 }, { ficha: ficha('Vampiro: A Máscara 5e', { FOR: 2 }, 1, 1), username: 'eu', rnd: faces(10, [1, 6, 3]) });
    expect(f.detail.resultado?.grau).toBe('falha_bestial');
  });
  it('graus iguais aos do serviço Dados', () => {
    expect([grauD20(25, 15, 12, true), grauD20(14, 15, 20, true), grauD20(5, 15, 1, true)]).toEqual(['sucesso_critico', 'sucesso', 'falha_critica']);
    expect([grauD100(1, 40), grauD100(96, 40), grauD100(96, 60), grauD100(8, 40), grauD100(40, 40)]).toEqual(['critico', 'desastre', 'falha', 'extremo', 'normal']);
  });
  it('sem a ficha guardada não inventa um resultado', () => {
    expect(() => lancarLocal(teste, { username: 'eu' })).toThrow('não está guardada');
  });
});
