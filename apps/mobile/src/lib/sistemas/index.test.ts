import { describe, expect, it } from 'vitest';
import { catalogoDe, sistemaDe, SISTEMAS } from './index';

describe('sistemaDe', () => {
  it('reconhece os nomes guardados e os aliases antigos', () => {
    expect(sistemaDe('Ordem Paranormal')).toBe('ordem');
    expect(sistemaDe('ordem-paranormal')).toBe('ordem');
    expect(sistemaDe('D&D 5e')).toBe('dnd5e');
    expect(sistemaDe('  vampiro: a máscara 5e ')).toBe('vtm5');
    expect(sistemaDe('Call of Cthulhu 7e')).toBe('coc7');
  });
  it('um nome desconhecido é um sistema próprio', () => {
    expect(sistemaDe('Mausritter')).toBe('proprio');
    expect(sistemaDe(undefined)).toBe('proprio');
  });
});

describe('lista de sistemas', () => {
  it('tem os 7 da lista, com o sistema próprio no fim', () => {
    expect(SISTEMAS.map((s) => s.id)).toEqual(['dnd5e', 'ordem', 'pf2e', 'coc7', 'vtm5', 't20', 'proprio']);
  });
  it('o catálogo de Ordem Paranormal existe', () => {
    expect(catalogoDe('ordem')?.nome).toBe('Ordem Paranormal');
  });
});
