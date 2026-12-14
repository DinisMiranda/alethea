import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { TipoDado } from './mao';
import { aleatorio, elementoDoValor, simetria, solido, topo, valorDoElemento } from './solidos';

const TIPOS: TipoDado[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
const N = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };

describe('sólidos', () => {
  it.each(TIPOS)('%s tem uma face por valor e opostos que somam N+1', (tipo) => {
    const s = solido(tipo);
    expect(s.F).toHaveLength(tipo === 'd4' ? 4 : N[tipo]);
    if (tipo !== 'd4') {
      expect([...s.valores].sort((a, b) => a - b)).toEqual(Array.from({ length: N[tipo] }, (_, i) => i + 1));
      s.F.forEach((f, i) => {
        const o = s.F.findIndex((g) => g.n.dot(f.n) < -0.999);
        expect(s.valores[i] + s.valores[o]).toBe(N[tipo] + 1);
      });
    }
  });

  it.each(TIPOS)('%s: para qualquer face caída e qualquer valor pedido, a simetria põe o valor pedido em cima', (tipo) => {
    const s = solido(tipo);
    const rnd = aleatorio(42);
    for (let caiu = 0; caiu < N[tipo]; caiu++) {
      // Uma orientação física qualquer com o elemento `caiu` para cima (e rodada à volta da vertical).
      const cima = tipo === 'd4' ? s.V[caiu].clone().normalize() : s.F[caiu].n.clone();
      const qFisica = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd() * 6.28)
        .multiply(new Quaternion().setFromUnitVectors(cima, new Vector3(0, 1, 0)));
      expect(topo(s, qFisica).i).toBe(caiu);
      for (let valor = 1; valor <= N[tipo]; valor++) {
        const quer = elementoDoValor(s, valor);
        const final = qFisica.clone().multiply(simetria(s, quer, caiu));
        const t = topo(s, final);
        expect(valorDoElemento(s, t.i)).toBe(valor);
        expect(t.alinhamento).toBeGreaterThan(0.33 - 1e-6);
      }
    }
  });

  it('o gerador com semente repete a sequência', () => {
    const a = aleatorio(7), b = aleatorio(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
