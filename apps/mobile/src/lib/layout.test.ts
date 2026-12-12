import { describe, expect, it } from 'vitest';
import { classeDe, colunasPara, temRail } from './layout';

describe('classeDe', () => {
  it('separa telemóvel, tablet e ecrã largo pelos breakpoints', () => {
    expect(classeDe(320)).toBe('compacto');
    expect(classeDe(599)).toBe('compacto');
    expect(classeDe(600)).toBe('medio');
    expect(classeDe(1023)).toBe('medio');
    expect(classeDe(1024)).toBe('largo');
    expect(classeDe(1920)).toBe('largo');
  });
});

describe('colunasPara', () => {
  const grelha = { compacto: 1, medio: 2, largo: 3 };
  it('escolhe as colunas da classe', () => {
    expect(colunasPara('compacto', grelha)).toBe(1);
    expect(colunasPara('medio', grelha)).toBe(2);
    expect(colunasPara('largo', grelha)).toBe(3);
  });
  it('usa a classe anterior quando falta uma', () => {
    expect(colunasPara('largo', { compacto: 2, medio: 3 })).toBe(3);
    expect(colunasPara('medio', { compacto: 2 })).toBe(2);
  });
});

describe('temRail', () => {
  it('só há barra lateral fora do telemóvel', () => {
    expect(temRail('compacto')).toBe(false);
    expect(temRail('medio')).toBe(true);
    expect(temRail('largo')).toBe(true);
  });
});
