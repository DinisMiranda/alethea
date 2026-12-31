import { describe, expect, it } from 'vitest';
import { juntarAoResumo, resumirCombate } from './resumoCombate';
import type { Combate, Combatente } from './types';

const p = (nome: string, x: Partial<Combatente> = {}): Combatente =>
  ({ id: nome, nome, characterId: null, ownerId: null, iniciativa: 1, pvAtual: 5, pvMaximo: 10, saude: 'ferido', condicoes: [], visivel: true, ...x });
const c = (combatentes: Combatente[], ronda = 4, estado: Combate['estado'] = 'ativo') => ({ ronda, estado, combatentes }) as Combate;
const caido = { pvAtual: 0, saude: 'caido' } as const;

describe('resumo do combate', () => {
  it('conta as rondas, junta os inimigos iguais e diz como o grupo acabou', () => {
    expect(resumirCombate(c([p('Goblin 1', caido), p('Goblin 2', caido), p('Ogre'), p('Maren', { characterId: 'f', pvAtual: 14, pvMaximo: 21 }), p('Vex', { characterId: 'g', ...caido })])))
      .toBe('Combate de 4 rondas contra 2 × Goblin e Ogre. Caíram 2 × Goblin. No fim: Maren com 14 de 21 PV. Vex caiu.');
  });
  it('uma ronda, inimigos todos caídos', () => expect(resumirCombate(c([p('Ogre', caido)], 1))).toBe('Combate de 1 ronda contra Ogre. Os inimigos caíram todos.'));
  it('nunca revela quem ficou escondido', () => {
    expect(resumirCombate(c([p('Goblin'), p('Sombra', { visivel: false, ...caido })]))).toBe('Combate de 4 rondas contra Goblin.');
    expect(resumirCombate(c([p('Sombra', { visivel: false })]))).toBeNull();
  });
  it('sem PV conhecidos, não inventa', () => expect(resumirCombate(c([p('Vex', { characterId: 'f', pvAtual: null, pvMaximo: null, saude: null })]))).toBe('Combate de 4 rondas.'));
  it('um combate que não começou não dá resumo', () => expect(resumirCombate(c([p('Goblin')], 0, 'preparar'))).toBeNull());
  it('junta ao que já estava, e avisa quando não cabe', () => {
    expect(juntarAoResumo('Chegaram à torre. ', 'Combate.')).toBe('Chegaram à torre.\n\nCombate.');
    expect(juntarAoResumo('', 'Combate.')).toBe('Combate.');
    expect(juntarAoResumo('x'.repeat(4995), 'Combate.')).toBeNull();
  });
});
