import { describe, expect, it } from 'vitest';
import { escolhasLivresDaClasse, pontosRestantes, problemasAtributos, recursosIniciais, periciasFixas } from './regras';

// Números do livro base de Ordem Paranormal (criação de personagem, NEX 5 %). Confirmar com o livro.
const base = { AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 };

describe('atributos (4 pontos, máximo 3, um pode ir a 0)', () => {
  it('começa com 4 pontos e baixar um para 0 dá mais um', () => {
    expect(pontosRestantes(base)).toBe(4);
    expect(pontosRestantes({ ...base, FOR: 0 })).toBe(5);
    expect(pontosRestantes({ AGI: 3, FOR: 0, INT: 2, PRE: 2, VIG: 2 })).toBe(0);
  });
  it('aponta o que está errado', () => {
    expect(problemasAtributos({ AGI: 3, FOR: 1, INT: 2, PRE: 2, VIG: 1 })).toEqual([]);
    expect(problemasAtributos({ ...base, AGI: 4 })).toContain('Nenhum atributo pode passar de 3 na criação.');
    expect(problemasAtributos({ ...base, AGI: 0, FOR: 0 })).toContain('Só um atributo pode ficar a 0.');
    expect(problemasAtributos({ AGI: 3, FOR: 3, INT: 3, PRE: 1, VIG: 1 })).toContain('Gastaste pontos a mais.');
  });
});

describe('recursos iniciais por classe', () => {
  it('combatente, especialista e ocultista', () => {
    const a = { AGI: 2, FOR: 2, INT: 1, PRE: 2, VIG: 2 };
    expect(recursosIniciais('combatente', a)).toEqual({ pv: 22, pe: 4, san: 12 });
    expect(recursosIniciais('especialista', a)).toEqual({ pv: 18, pe: 5, san: 16 });
    expect(recursosIniciais('ocultista', a)).toEqual({ pv: 14, pe: 6, san: 20 });
  });
});

describe('perícias da classe', () => {
  it('escolhas livres somam o Intelecto', () => {
    expect(escolhasLivresDaClasse('combatente', 2)).toBe(3);
    expect(escolhasLivresDaClasse('especialista', 1)).toBe(8);
    expect(escolhasLivresDaClasse('ocultista', 0)).toBe(3);
  });
  it('o ocultista treina sempre Ocultismo e Vontade', () => {
    expect(periciasFixas('ocultista')).toEqual(['Ocultismo', 'Vontade']);
    expect(periciasFixas('especialista')).toEqual([]);
  });
});
