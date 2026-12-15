import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { TipoDado } from './mao';
import { simularAteAssentar, simularPorPartes } from './simular';

describe('simulação do lançamento', () => {
  it('os dados param dentro da mesa, pousados numa face, em menos de 6 s', () => {
    const tipos: TipoDado[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd6', 'd20'];
    const limites = { x: 9, z: 5 };
    const dados = tipos.map((tipo, i) => ({
      tipo, p: new Vector3((i % 4 - 1.5) * 1.9, 3.2, 3), q: new Quaternion(), v: { x: 2, y: -2, z: -22 },
    }));
    const sim = simularAteAssentar(dados, limites);
    expect(sim.n).toBeLessThan(60 * 6);
    expect(sim.encostado).toBe(false);
    sim.fot.forEach((f) => {
      const o = (sim.n - 1) * 7;
      expect(Math.abs(f[o])).toBeLessThan(limites.x);
      expect(Math.abs(f[o + 2])).toBeLessThan(limites.z);
      expect(f[o + 1]).toBeLessThan(1.5);
    });
  });

  const doze = (): Parameters<typeof simularAteAssentar>[0] => (['d20', 'd6', 'd8', 'd10', 'd12', 'd4'] as TipoDado[])
    .concat(['d20', 'd6', 'd8', 'd10', 'd12', 'd4'])
    .map((tipo, i) => ({ tipo, p: new Vector3((i % 4) * 2 - 3, 3.2, 1 + Math.floor(i / 4) * 1.9), q: new Quaternion(), v: { x: 2, y: -2, z: -22 } }));

  it('aos bocados dá exatamente o mesmo lançamento que de uma vez', async () => {
    const limites = { x: 7, z: 5 };
    const inteira = simularAteAssentar(doze(), limites);
    const partes = await simularPorPartes(doze(), limites, { fatia: 1 });
    expect(partes?.n).toBe(inteira.n);
    expect(partes?.finais.map((q) => q.toArray())).toEqual(inteira.finais.map((q) => q.toArray()));
  });

  it('pára a meio quando é cancelado', async () => {
    let vezes = 0;
    const sim = await simularPorPartes(doze(), { x: 7, z: 5 }, { fatia: 0, cancelado: () => ++vezes > 2 });
    expect(sim).toBeNull();
  });
});
