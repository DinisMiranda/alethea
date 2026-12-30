import { describe, expect, it } from 'vitest';
import { escreverIniciativa, juntar, lancarIniciativa, LIMITE_COMBATENTES, passarTurno, saude, tirar, vistaPara } from '../src/services/regras.js';

const p = (id, iniciativa = null, extra = {}) => ({ id, nome: id, characterId: null, ownerId: null, recurso: null, iniciativa, pvAtual: 10, pvMaximo: 10, condicoes: [], visivel: true, ...extra });
const combate = (combatentes, extra = {}) => ({ id: 'x', mestreId: 'rita', estado: 'preparar', ronda: 0, turno: null, versao: 1, combatentes, ...extra });
const ids = (c) => c.combatentes.map((x) => x.id);

describe('ordem de iniciativa', () => {
  it('maior primeiro, empates pela ordem de entrada, sem iniciativa no fim', () => {
    const c = combate([p('a'), p('b', 12), p('c', 18), p('d', 12)]);
    juntar(c, [p('e', 15), p('f')]);
    expect(ids(c)).toEqual(['c', 'e', 'b', 'd', 'a', 'f']);
  });
  it('lança para todos com o dado e o bónus pedidos', () => {
    const c = combate([p('a'), p('b'), p('c')]);
    const lances = [5, 20, 11];
    const lados = [];
    lancarIniciativa(c, { dado: 20, bonus: { a: 8 } }, (n) => { lados.push(n); return lances.shift(); });
    expect(lados).toEqual([20, 20, 20]);
    expect(c.combatentes.map((x) => [x.id, x.iniciativa])).toEqual([['b', 20], ['a', 13], ['c', 11]]);
  });
  it('os valores escritos só mudam quem vem na lista; null apaga', () => {
    const c = combate([p('a', 10), p('b', 9), p('c', 8)]);
    escreverIniciativa(c, { c: 30, a: null });
    expect(c.combatentes.map((x) => [x.id, x.iniciativa])).toEqual([['c', 30], ['b', 9], ['a', null]]);
    expect(() => escreverIniciativa(c, { z: 1 })).toThrow(expect.objectContaining({ status: 404 }));
  });
  it('mudar a ordem a meio não muda de quem é a vez', () => {
    const c = combate([p('a', 10), p('b', 5)], { estado: 'ativo', ronda: 2, turno: 'a' });
    escreverIniciativa(c, { b: 20 });
    expect(ids(c)).toEqual(['b', 'a']);
    expect(c.turno).toBe('a');
  });
});

describe('turnos', () => {
  it('avançar começa o combate, dá a volta e conta as rondas; recuar desfaz', () => {
    const c = combate([p('a', 3), p('b', 2)]);
    const estados = [];
    for (let i = 0; i < 4; i++) { passarTurno(c, 'avancar'); estados.push([c.estado, c.ronda, c.turno]); }
    expect(estados).toEqual([['ativo', 1, 'a'], ['ativo', 1, 'b'], ['ativo', 2, 'a'], ['ativo', 2, 'b']]);
    passarTurno(c, 'recuar');
    passarTurno(c, 'recuar');
    expect([c.ronda, c.turno]).toEqual([1, 'b']);
    passarTurno(c, 'recuar');
    expect(() => passarTurno(c, 'recuar')).toThrow(expect.objectContaining({ status: 400 }));
    expect([c.ronda, c.turno]).toEqual([1, 'a']);
  });
  it('não começa sem combatentes nem recua antes de começar', () => {
    expect(() => passarTurno(combate([]), 'avancar')).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => passarTurno(combate([p('a')]), 'recuar')).toThrow(expect.objectContaining({ status: 400 }));
  });
  it('com um só combatente, cada avanço é uma ronda', () => {
    const c = combate([p('a')]);
    passarTurno(c, 'avancar'); passarTurno(c, 'avancar');
    expect([c.ronda, c.turno]).toEqual([2, 'a']);
  });
  it('tirar quem está a jogar passa a vez ao seguinte', () => {
    const c = combate([p('a'), p('b'), p('c')], { estado: 'ativo', ronda: 1, turno: 'b' });
    tirar(c, 'b');
    expect([c.ronda, c.turno]).toEqual([1, 'c']);
    tirar(c, 'c');
    expect([c.ronda, c.turno]).toEqual([2, 'a']);
    tirar(c, 'a');
    expect(c.turno).toBeNull();
    juntar(c, [p('d')]);
    passarTurno(c, 'avancar');
    expect([c.ronda, c.turno]).toEqual([2, 'd']);
  });
  it('tirar outro combatente não mexe na vez', () => {
    const c = combate([p('a'), p('b')], { estado: 'ativo', ronda: 1, turno: 'b' });
    tirar(c, 'a');
    expect([c.ronda, c.turno]).toEqual([1, 'b']);
    expect(() => tirar(c, 'a')).toThrow(expect.objectContaining({ status: 404 }));
  });
});

describe('juntar', () => {
  it('uma ficha só entra uma vez, mesmo repetida no mesmo pedido', () => {
    const ficha = (id) => p(id, null, { characterId: 'f1' });
    expect(() => juntar(combate([ficha('a')]), [ficha('b')])).toThrow(expect.objectContaining({ status: 409 }));
    expect(() => juntar(combate([]), [ficha('a'), ficha('b')])).toThrow(expect.objectContaining({ status: 409 }));
  });
  it('tem limite de combatentes', () => {
    const muitos = Array.from({ length: LIMITE_COMBATENTES }, (_, i) => p(`p${i}`));
    expect(() => juntar(combate(muitos), [p('mais')])).toThrow(expect.objectContaining({ status: 400 }));
  });
});

describe('o que cada um vê', () => {
  const c = combate([
    p('vex', 15, { characterId: 'f1', ownerId: 'tiago', recurso: 'pv', pvAtual: 7, pvMaximo: 18 }),
    p('zumbi', 12, { pvAtual: 4, pvMaximo: 30 }),
    p('sombra', 9, { visivel: false }),
    p('lia', 3, { characterId: 'f2', ownerId: 'ana', recurso: 'pv', visivel: false }),
  ], { estado: 'ativo', ronda: 1, turno: 'sombra' });

  it('o mestre vê tudo', () => {
    const v = vistaPara(c, 'mestre', 'rita');
    expect(ids(v)).toEqual(['vex', 'zumbi', 'sombra', 'lia']);
    expect(v.combatentes[1]).toMatchObject({ pvAtual: 4, pvMaximo: 30, saude: 'critico' });
    expect(v.turno).toBe('sombra');
  });
  it('o jogador não recebe PV de inimigos, escondidos, nem que é a vez de um escondido', () => {
    const v = vistaPara(c, 'jogador', 'tiago');
    expect(ids(v)).toEqual(['vex', 'zumbi']);
    expect(v.combatentes[0]).toMatchObject({ pvAtual: 7, pvMaximo: 18 });
    expect(v.combatentes[1].saude).toBe('critico');
    expect(v.combatentes[1]).not.toHaveProperty('pvAtual');
    expect(v.combatentes[1]).not.toHaveProperty('pvMaximo');
    expect(v.turno).toBeNull();
    expect(JSON.stringify(v)).not.toContain('sombra');
  });
  it('cada um vê sempre a sua ficha, mesmo escondida', () => {
    expect(ids(vistaPara(c, 'jogador', 'ana'))).toEqual(['vex', 'zumbi', 'lia']);
  });
  it('estado aproximado dos PV', () => {
    const s = (pvAtual, pvMaximo) => saude({ pvAtual, pvMaximo });
    expect([s(20, 20), s(19, 20), s(6, 20), s(5, 20), s(0, 20), s(null, null)]).toEqual(['ileso', 'ferido', 'ferido', 'critico', 'caido', null]);
  });
});
