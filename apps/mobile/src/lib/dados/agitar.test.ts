import { describe, expect, it } from 'vitest';
import { criarDetetorAgitar } from './agitar';

/** Amostras do acelerómetro a 50 ms, em g. Parado: só a gravidade (0, 0, -1). */
const parado = { x: 0, y: 0, z: -1 };
const abanao = (x: number) => ({ x, y: 0.4, z: -1 });

function correr(amostras: { x: number; y: number; z: number }[]) {
  const d = criarDetetorAgitar();
  return amostras.map((a, i) => d.amostra(a, i * 50)).filter((e) => e !== null);
}

describe('abanar o telemóvel para lançar', () => {
  it('parado ou com mexidas normais não faz nada', () => {
    expect(correr(Array(40).fill(parado))).toEqual([]);
    // Pegar no telemóvel e andar: picos isolados abaixo de ~1,9 g.
    expect(correr([parado, abanao(0.8), parado, abanao(-0.9), parado, parado])).toEqual([]);
  });

  it('um pico forte sozinho (uma pancada) não chega para começar', () => {
    expect(correr([parado, abanao(2.5), ...Array(20).fill(parado)])).toEqual([]);
  });

  it('dois abanões seguidos começam; parar de abanar lança', () => {
    const ev = correr([parado, abanao(2.2), abanao(-2.4), abanao(2.1), abanao(-2.3), ...Array(10).fill(parado)]);
    expect(ev.map((e) => e.tipo)).toEqual(['comecou', 'acabou']);
  });

  it('o lado do último abanão dá o desvio, entre -1 e 1', () => {
    const ev = correr([abanao(-2.2), abanao(2.6), ...Array(10).fill(parado)]);
    const fim = ev.find((e) => e.tipo === 'acabou');
    expect(fim && fim.tipo === 'acabou' && fim.lado).toBeGreaterThan(0);
    expect(fim && fim.tipo === 'acabou' && Math.abs(fim.lado)).toBeLessThanOrEqual(1);
  });

  it('abanar sem parar durante muito tempo lança na mesma ao fim de 3 s', () => {
    const muito = Array.from({ length: 80 }, (_, i) => abanao(i % 2 ? 2.3 : -2.3));
    const ev = correr(muito);
    expect(ev.map((e) => e.tipo)).toEqual(['comecou', 'acabou']);
  });

  it('depois de lançar, espera um pouco antes de aceitar outro abanão', () => {
    const d = criarDetetorAgitar();
    const t = { v: 0 };
    const passo = (a: { x: number; y: number; z: number }) => { t.v += 50; return d.amostra(a, t.v); };
    [abanao(2.2), abanao(-2.2), ...Array(6).fill(parado)].forEach(passo);
    expect(passo(abanao(2.2))).toBeNull();
    expect(passo(abanao(-2.2))).toBeNull();
  });

  it('com o telemóvel parado outra vez, um abanão novo volta a lançar', () => {
    const ev = correr([abanao(2.2), abanao(-2.2), ...Array(24).fill(parado), abanao(2.2), abanao(-2.2), ...Array(8).fill(parado)]);
    expect(ev.map((e) => e.tipo)).toEqual(['comecou', 'acabou', 'comecou', 'acabou']);
  });
});
