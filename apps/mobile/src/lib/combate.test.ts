import { describe, expect, it } from 'vitest';
import { aJogar, aSeguir, condicoesPara, fichasForaDoCombate, iniciativaDeReforco, inteiro, limitarPv, maisRecente, minhaVez, nomesDeInimigos, pedidoIniciativa, resumoCombate, textoVida, trocarCondicao } from './combate';
import { catalogoDe } from './sistemas';
import type { Character, Combate, Combatente } from './types';

const p = (id: string, x: Partial<Combatente> = {}): Combatente => ({ id, characterId: null, ownerId: null, nome: id, iniciativa: null, saude: null, condicoes: [], visivel: true, ...x });
const c = (x: Partial<Combate> = {}): Combate => ({ id: 'c1', campaignId: 'k1', estado: 'ativo', ronda: 1, turno: 'a', versao: 3, papel: 'mestre', combatentes: [p('a'), p('b')], createdAt: '2026-12-30T10:00:00Z', ...x });
const ficha = (attributes: Record<string, number>, skills: { nome: string; bonus: number }[] = []) =>
  ({ id: 'f1', name: 'Vex', system: '', attributes, skills: skills.map((s) => ({ ...s, treinada: true })), rituals: [], weapons: [] }) as Character;

describe('qual combate vale', () => {
  it('uma resposta atrasada não desfaz uma mudança mais nova', () => {
    const atual = c({ versao: 5 });
    expect(maisRecente(atual, c({ versao: 4 }))).toBe(atual);
    expect(maisRecente(atual, c({ versao: 6 }))?.versao).toBe(6);
  });
  it('com a mesma versão fica o que chegou (PV mudados na ficha)', () => {
    const novo = c({ combatentes: [p('a', { pvAtual: 2, pvMaximo: 9 })] });
    expect(maisRecente(c(), novo)).toBe(novo);
  });
  it('um combate terminado deixa a mesa sem combate, mas não apaga o seguinte', () => {
    expect(maisRecente(c(), c({ estado: 'terminado', versao: 9 }))).toBeNull();
    const seguinte = c({ id: 'c2' });
    expect(maisRecente(seguinte, c({ estado: 'terminado' }))).toBe(seguinte);
  });
  it('entre dois combates, vale o que foi aberto depois', () => {
    const novo = c({ id: 'c2', versao: 1, createdAt: '2026-12-30T11:00:00Z' });
    expect(maisRecente(c(), novo)).toBe(novo);
    expect(maisRecente(novo, c({ versao: 9 }))).toBe(novo);
  });
  it('sem combate no servidor, fica sem combate', () => expect(maisRecente(c(), null)).toBeNull());
});

describe('turnos', () => {
  it('depois do último joga o primeiro', () => {
    expect(aJogar(c({ turno: 'b' }))?.id).toBe('b');
    expect(aSeguir(c({ turno: 'b' }))?.id).toBe('a');
  });
  it('sem turno, ou sozinho, não há seguinte', () => {
    expect(aSeguir(c({ turno: null }))).toBeNull();
    expect(aSeguir(c({ combatentes: [p('a')] }))).toBeNull();
  });
});

describe('de quem é a vez', () => {
  const meu = c({ papel: 'jogador', combatentes: [p('a', { ownerId: 'eu', nome: 'Vex' }), p('b', { nome: 'Goblin' })] });
  it('diz ao jogador que é a vez dele', () => {
    expect(resumoCombate(meu, 'eu')).toEqual({ minha: true, texto: 'É a tua vez' });
    expect(resumoCombate({ ...meu, turno: 'b' }, 'eu').texto).toBe('A vez de Goblin');
  });
  it('não revela quem está escondido', () => expect(resumoCombate({ ...meu, turno: null }, 'eu').texto).toBe('O mestre está a jogar'));
  it('o mestre com uma ficha sua não recebe o aviso, nem ninguém antes de começar', () => {
    expect(minhaVez({ ...meu, papel: 'mestre' }, 'eu')).toBe(false);
    expect(minhaVez({ ...meu, estado: 'preparar' }, 'eu')).toBe(false);
  });
});

describe('vida', () => {
  it('mostra os PV a quem os recebe e o estado a quem não', () => {
    expect(textoVida(p('a', { pvAtual: 0, pvMaximo: 12, saude: 'caido' }))).toBe('0 de 12');
    expect(textoVida(p('a', { saude: 'critico' }))).toBe('Muito ferido');
    expect(textoVida(p('a', { pvAtual: null, pvMaximo: null }))).toBeNull();
  });
  it('não passa do máximo nem desce de zero', () => {
    expect(limitarPv(30, 24)).toBe(24);
    expect(limitarPv(-4, 24)).toBe(0);
  });
  it('lê números inteiros', () => {
    expect(inteiro(' 12 ')).toBe(12);
    expect(inteiro('−2')).toBe(-2);
    expect(inteiro('')).toBeNull();
    expect(inteiro('3,5')).toBeNull();
  });
});

describe('nomes dos inimigos', () => {
  it('numera vários iguais e continua a contagem', () => {
    expect(nomesDeInimigos('Goblin', 1, [])).toEqual(['Goblin']);
    expect(nomesDeInimigos('Goblin', 3, [])).toEqual(['Goblin 1', 'Goblin 2', 'Goblin 3']);
    expect(nomesDeInimigos('goblin', 1, ['Goblin'])).toEqual(['goblin 2']);
    expect(nomesDeInimigos('Goblin', 2, ['Goblin 1', 'Goblin 4', 'Orc'])).toEqual(['Goblin 5', 'Goblin 6']);
  });
});

describe('iniciativa por sistema', () => {
  const mesa = [p('a', { characterId: 'f1' }), p('b')];
  const seis = () => 6;
  it('D&D: o servidor lança 1d20 com o modificador de DES', () => {
    expect(pedidoIniciativa('dnd5e', mesa, [ficha({ DES: 16 })])).toEqual({ dado: 20, bonus: { a: 3 } });
  });
  it('Pathfinder usa a Perceção e Tormenta a Iniciativa', () => {
    expect(pedidoIniciativa('pf2e', mesa, [ficha({ SAB: 2 }, [{ nome: 'Perceção', bonus: 4 }])])).toEqual({ dado: 20, bonus: { a: 6 } });
    expect(pedidoIniciativa('t20', mesa, [ficha({ DES: 1 }, [{ nome: 'Iniciativa', bonus: 3 }])])).toEqual({ dado: 20, bonus: { a: 4 } });
  });
  it('Ordem: tantos d20 como a Agilidade, fica o maior; com 0, o menor de dois', () => {
    const dados = [4, 17, 9, 12];
    expect(pedidoIniciativa('ordem', mesa, [ficha({ AGI: 3 }, [{ nome: 'Iniciativa', bonus: 5 }])], () => dados.shift()!)).toEqual({ valores: { a: 22, b: 12 } });
    const zero = [15, 8, 3];
    expect(pedidoIniciativa('ordem', mesa, [ficha({ AGI: 0 })], () => zero.shift()!)).toEqual({ valores: { a: 8, b: 3 } });
  });
  it('Cthulhu ordena pela DES e não inventa a dos inimigos', () => {
    expect(pedidoIniciativa('coc7', mesa, [ficha({ DES: 65 })])).toEqual({ valores: { a: 65, b: null } });
    expect(iniciativaDeReforco('coc7')).toBeUndefined();
    expect(iniciativaDeReforco('dnd5e', seis)).toBe(6);
  });
});

describe('condições e fichas', () => {
  it('as do sistema primeiro e as da mesa no fim, sem repetir', () => {
    const l = condicoesPara(catalogoDe('vtm5'), ['frenesi', 'Em chamas']);
    expect(l.at(-1)).toBe('Em chamas');
    expect(l.filter((x) => x.toLowerCase() === 'frenesi')).toHaveLength(1);
  });
  it('troca sem ligar a maiúsculas', () => {
    expect(trocarCondicao(['Caído'], 'caído')).toEqual([]);
    expect(trocarCondicao([], 'Cego')).toEqual(['Cego']);
  });
  it('diz que fichas ainda não entraram', () => {
    expect(fichasForaDoCombate(c({ combatentes: [p('a', { characterId: 'f1' })] }), [ficha({}), { ...ficha({}), id: 'f2' }]).map((f) => f.id)).toEqual(['f2']);
  });
});
