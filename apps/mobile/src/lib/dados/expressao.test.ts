import { describe, expect, it } from 'vitest';
import { bonito, escrever, juntar, ler, modificador, modificar, quantos } from './expressao';

describe('ler e escrever expressões', () => {
  it('lê dados, keep e constantes, e volta a escrever igual', () => {
    const { termos, erro } = ler('2d20kh1 + 1d8 - 3');
    expect(erro).toBeNull();
    expect(termos).toEqual([
      { sinal: 1, n: 2, lados: 20, keep: 'kh', kn: 1 },
      { sinal: 1, n: 1, lados: 8 },
      { sinal: -1, k: 3 },
    ]);
    expect(escrever(termos)).toBe('2d20kh1 + 1d8 - 3');
  });

  it('aceita d sem número (d20 = 1d20) e maiúsculas', () => {
    expect(ler('D20+2').termos).toEqual([{ sinal: 1, n: 1, lados: 20 }, { sinal: 1, k: 2 }]);
  });

  it('recusa dados que não existem e quantidades fora do limite', () => {
    expect(ler('1d7').erro).toMatch(/7 lados/);
    expect(ler('101d6').erro).toMatch(/entre 1 e 100/);
    expect(ler('2d6+abc').erro).toMatch(/Não percebi/);
    expect(ler('2d6*2').erro).toMatch(/Não percebi/);
  });

  it('expressão vazia não tem termos nem erro', () => {
    expect(ler('  ')).toEqual({ termos: [], erro: null });
  });

  it('bonito põe espaços e escreve o keep por extenso', () => {
    expect(bonito('2d20kh1+5')).toBe('2d20 fica o maior + 5');
    expect(bonito('1d8-1')).toBe('1d8 − 1');
  });
});

describe('editar a mão', () => {
  it('juntar soma ao termo que já existe e põe dados novos antes das constantes', () => {
    expect(juntar('2d6+3', 6, 1)).toBe('3d6 + 3');
    expect(juntar('2d6+3', 20, 1)).toBe('2d6 + 1d20 + 3');
    expect(juntar('', 8, 1)).toBe('1d8');
  });

  it('tirar o último dado de um tipo remove o termo; não mexe nos termos com keep', () => {
    expect(juntar('1d6+1d8', 6, -1)).toBe('1d8');
    expect(juntar('2d20kh1', 20, 1)).toBe('2d20kh1 + 1d20');
    expect(juntar('1d8', 6, -1)).toBe('1d8');
  });

  it('o modificador junta todas as constantes num só termo', () => {
    expect(modificador('1d20+2+3-1')).toBe(4);
    expect(modificar('1d20+2', 1)).toBe('1d20 + 3');
    expect(modificar('1d20+1', -1)).toBe('1d20');
    expect(modificar('1d20', -2)).toBe('1d20 - 2');
  });

  it('quantos conta só os dados positivos sem keep', () => {
    expect(quantos('2d6+1d6-1d6+2d20kh1', 6)).toBe(3);
    expect(quantos('2d6+1d6-1d6+2d20kh1', 20)).toBe(0);
  });
});
