import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DadoDef } from '@/lib/dados/mao';
import { criarMotor, type EstadoMesa } from './motor';

// Sem GL: um renderer que não desenha nada. O motor só precisa destes métodos.
const rendererFalso = () => ({
  render: vi.fn(), setSize: vi.fn(), dispose: vi.fn(), shadowMap: {}, capabilities: { getMaxAnisotropy: () => 1 },
}) as unknown as THREE.WebGLRenderer;

const D20: DadoDef = { tipo: 'd20', variante: 'normal', cor: 'osso' };

function montar(pedido: () => Promise<DadoDef[]>) {
  const estados: EstadoMesa[] = [];
  const o = { assentou: vi.fn(), erro: vi.fn() };
  const motor = criarMotor({
    renderer: rendererFalso(), cores: { luz: '#ffffff', sombra: '#000000', dado: { osso: { corpo: '#fff', tinta: '#000', friso: '#c90' }, fome: { corpo: '#a00', tinta: '#fff', friso: '#000' } } },
    limite: 12, compacto: true, material: 'padrao', textura: () => new THREE.Texture(),
    // Com movimento reduzido não há física nem animação: o resultado assenta logo.
    reduzirMovimento: () => true,
    aoAgarrar: pedido, aoAssentar: o.assentou, aoErro: o.erro, aoEstado: (e) => estados.push(e),
  });
  motor.redimensionar(400, 300);
  return { motor, estados, ...o };
}

describe('motor da mesa', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('lança, espera pelo servidor e assenta com o valor pedido em cima', async () => {
    const t = montar(() => Promise.resolve([{ ...D20, valor: 17 }]));
    t.motor.definirMao([D20]);
    expect(t.motor.lancar()).toBe(true);
    await vi.runAllTimersAsync();
    expect(t.estados).toEqual(['mao', 'agarrado', 'a-espera', 'resultado']);
    expect(t.assentou).toHaveBeenCalledOnce();
    expect(t.motor.leituras()).toEqual([expect.objectContaining({ lido: 17, servidor: 17 })]);
  });

  it('com erro do servidor volta à mão e avisa', async () => {
    const t = montar(() => Promise.reject(new Error('sem rede')));
    t.motor.definirMao([D20]);
    t.motor.lancar();
    await vi.runAllTimersAsync();
    expect(t.estados.at(-1)).toBe('mao');
    expect(t.erro).toHaveBeenCalledWith(expect.objectContaining({ message: 'sem rede' }));
    expect(t.assentou).not.toHaveBeenCalled();
  });

  it('enquanto lança ignora uma mão nova e não deixa lançar outra vez', async () => {
    let resolver: (d: DadoDef[]) => void = () => {};
    const t = montar(() => new Promise((r) => { resolver = r; }));
    t.motor.definirMao([D20]);
    t.motor.lancar();
    await vi.advanceTimersByTimeAsync(10);
    expect(t.motor.estado).toBe('a-espera');
    t.motor.definirMao([D20, D20]);
    expect(t.motor.lancar()).toBe(false);
    resolver([{ ...D20, valor: 3 }]);
    await vi.runAllTimersAsync();
    expect(t.motor.leituras()).toHaveLength(1);
  });

  it('destruído com o pedido em voo: a resposta já não mexe no ecrã', async () => {
    let resolver: (d: DadoDef[]) => void = () => {};
    const t = montar(() => new Promise((r) => { resolver = r; }));
    t.motor.definirMao([D20]);
    t.motor.lancar();
    await vi.advanceTimersByTimeAsync(10);
    const antes = t.estados.length;
    t.motor.destruir();
    resolver([{ ...D20, valor: 3 }]);
    await vi.runAllTimersAsync();
    expect(t.estados.length).toBe(antes);
    expect(t.assentou).not.toHaveBeenCalled();
    expect(t.motor.lancar()).toBe(false);
  });
});
