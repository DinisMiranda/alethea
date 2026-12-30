import { describe, expect, it } from 'vitest';
import { ordenarSistemas, SISTEMAS } from './index';

describe('ordenarSistemas', () => {
  it('põe primeiro os preferidos e os acrescentados à mão, sem perder nem repetir nenhum', () => {
    const nomes = ordenarSistemas(['Mausritter', 'Ordem Paranormal']).map((s) => s.nome);
    expect(nomes.slice(0, 2)).toEqual(['Ordem Paranormal', 'Mausritter']);
    expect(new Set(nomes).size).toBe(SISTEMAS.length + 1);
  });
  it('sem preferências fica a ordem do catálogo', () => {
    expect(ordenarSistemas(undefined)).toEqual(SISTEMAS);
  });
});
