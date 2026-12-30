import { describe, expect, it } from 'vitest';
import { escalaDoPalco, janela, limparCodigo, membrosDaMesa, tituloDado } from './tv';
import type { Combate } from './types';

const mesa = (n: number, vez: number) => ({
  turno: String(vez), combatentes: Array.from({ length: n }, (_, i) => ({ id: String(i) })),
}) as unknown as Combate;
const ids = (c: ReturnType<typeof janela>) => c.linhas.map((p) => Number(p.id));

describe('Vista TV', () => {
  it('o palco cresce até à medida mais apertada', () => {
    expect(escalaDoPalco(1920, 1080)).toBe(2);
    expect(escalaDoPalco(1280, 1080)).toBeCloseTo(1.333, 2);
  });
  it('quem joga está sempre à vista, com muitos combatentes', () => {
    expect(janela(mesa(4, 2), 6)).toMatchObject({ antes: 0, depois: 0 });
    expect(ids(janela(mesa(10, 0), 4))).toEqual([0, 1, 2, 3]);
    expect(janela(mesa(10, 5), 4)).toMatchObject({ antes: 4, depois: 2 });
    expect(ids(janela(mesa(10, 9), 4))).toEqual([6, 7, 8, 9]);
    for (let v = 0; v < 10; v++) expect(ids(janela(mesa(10, v), 4))).toContain(v);
  });
  it('diz quem lançou e o quê', () => {
    expect(tituloDado({ quem: 'severian', label: 'Furtividade', expression: '1d20', total: 1, grau: null })).toBe('severian · Furtividade');
    expect(tituloDado({ quem: 'severian', label: null, expression: '1d20', total: 1, grau: null })).toBe('severian');
  });
  it('o mestre vem primeiro na mesa', () => {
    expect(membrosDaMesa([{ nome: 'a', papel: 'jogador' }, { nome: 'm', papel: 'mestre' }]).map((m) => m.nome)).toEqual(['m', 'a']);
  });
  it('o código só leva algarismos', () => expect(limparCodigo(' 47-29 8')).toBe('4729'));
});
