import { describe, expect, it } from 'vitest';
import { descreverTeste, faixaAtributo, formaRecurso, notacaoAtributo, recursosDaFicha, textoGrau } from './ficha';
import { catalogoDe } from './sistemas';

describe('recursos da ficha', () => {
  it('cada recurso tem uma forma: barra (máx. > 10), quadrados (dano e Fome em Vampiro) ou pontos', () => {
    expect(formaRecurso('ordem', 'pv', 24)).toBe('barra');
    expect(formaRecurso('vtm5', 'fome', 5)).toBe('quadrados');
    expect(formaRecurso('vtm5', 'vitalidade', 7)).toBe('quadrados');
    expect(formaRecurso('vtm5', 'humanidade', 10)).toBe('pontos');
    expect(formaRecurso('dnd5e', 'pv', 9)).toBe('barra');
    expect(formaRecurso('dnd5e', 'dv', 3)).toBe('pontos');
  });
  it('segue a ordem do catálogo, usa o nome dele e junta no fim os que não conhece', () => {
    const r = recursosDaFicha(catalogoDe('vtm5'), { fome: { atual: 2, maximo: 5 }, vitalidade: { atual: 6, maximo: 6 }, extra: { atual: 1, maximo: 3 } });
    expect(r.map((x) => x.chave)).toEqual(['vitalidade', 'fome', 'extra']);
    expect(r[0].nome).toBe('Vitalidade');
    expect(r[2].nome).toBe('Extra');
  });
  it('fichas antigas sem recursos dão lista vazia', () => {
    expect(recursosDaFicha(catalogoDe('ordem'), undefined)).toEqual([]);
  });
});

describe('atributos', () => {
  it('D&D mostra o modificador em grande e a pontuação em pequeno', () => {
    expect(notacaoAtributo('dnd5e', 16)).toEqual({ grande: '+3', pequeno: '16' });
    expect(notacaoAtributo('dnd5e', 8)).toEqual({ grande: '−1', pequeno: '8' });
  });
  it('Cthulhu mostra o valor, metade e um quinto', () => {
    expect(notacaoAtributo('coc7', 65)).toEqual({ grande: '65', pequeno: '½ 32 · ⅕ 13' });
  });
  it('Ordem, Vampiro e os outros mostram o valor', () => {
    expect(notacaoAtributo('ordem', 3)).toEqual({ grande: '3' });
    expect(notacaoAtributo('vtm5', 2)).toEqual({ grande: '2' });
  });
});

describe('o que se vai lançar', () => {
  it('em cada modo', () => {
    expect(descreverTeste('dnd5e', 16, 2, {})).toBe('1d20 + 5');
    expect(descreverTeste('dnd5e', 8, 0, { vantagem: 'vantagem' })).toBe('2d20, fica o maior − 1');
    expect(descreverTeste('pf2e', 4, 3, {})).toBe('1d20 + 7');
    expect(descreverTeste('ordem', 3, 5, {})).toBe('3d20, fica o maior + 5');
    expect(descreverTeste('ordem', 0, 0, {})).toBe('2d20, fica o menor');
    expect(descreverTeste('vtm5', 3, 3, { fome: 2 })).toBe('6 dados · 2 de Fome');
    expect(descreverTeste('vtm5', 2, 0, { fome: 5 })).toBe('2 dados · 2 de Fome');
    expect(descreverTeste('coc7', 50, 60, { pericia: true })).toBe('1d100 ≤ 60');
    expect(descreverTeste('coc7', 50, 60, { pericia: true, dadosBonus: 1 })).toBe('1d100 ≤ 60 · 1 de bónus');
    expect(descreverTeste('coc7', 50, 0, { dadosBonus: -2 })).toBe('1d100 ≤ 50 · 2 de penalização');
  });
});

describe('grau do resultado', () => {
  it('escreve o grau por extenso com o tom certo', () => {
    expect(textoGrau('sucesso_critico')).toEqual({ texto: 'Sucesso crítico', tom: 'marca', destaque: true });
    expect(textoGrau('dificil')).toEqual({ texto: 'Sucesso difícil', tom: 'sucesso', destaque: false });
    expect(textoGrau('falha')).toEqual({ texto: 'Falha', tom: 'secundario', destaque: false });
    expect(textoGrau('desastre')?.tom).toBe('perigo');
    expect(textoGrau('critico_confuso')).toEqual({ texto: 'Crítico confuso', tom: 'aviso', destaque: true });
    expect(textoGrau('falha_bestial')?.texto).toBe('Falha bestial');
    expect(textoGrau(undefined)).toBeNull();
  });
});

describe('faixaAtributo', () => {
  it('cada sistema tem a sua escala e o valor com que se começa', () => {
    expect(faixaAtributo('dnd5e')).toEqual({ min: 3, max: 20, inicial: 10 });
    expect(faixaAtributo('coc7')).toEqual({ min: 1, max: 99, inicial: 50 });
    expect(faixaAtributo('vtm5')).toEqual({ min: 1, max: 5, inicial: 1 });
    expect(faixaAtributo('ordem')).toEqual({ min: 0, max: 5, inicial: 1 });
    expect(faixaAtributo('pf2e')).toEqual({ min: -5, max: 10, inicial: 0 });
    expect(faixaAtributo('t20')).toEqual({ min: -5, max: 10, inicial: 0 });
    expect(faixaAtributo('proprio')).toEqual({ min: 0, max: 20, inicial: 0 });
  });
});
