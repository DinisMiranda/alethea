import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DadoDef, TipoDado } from '@/lib/dados/mao';
import { simularAteAssentar } from '@/lib/dados/simular';
import { solido, topo } from '@/lib/dados/solidos';
import { criarMotor, mesaParaDados, type EstadoMesa } from './motor';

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

  it('abanar agarra os dados e parar atira-os (sem dedo)', async () => {
    const t = montar(() => Promise.resolve([{ ...D20, valor: 9 }]));
    t.motor.definirMao([D20]);
    expect(t.motor.agitar()).toBe(true);
    expect(t.motor.estado).toBe('agarrado');
    expect(t.motor.agitar()).toBe(false);
    t.motor.atirar(0.5);
    await vi.runAllTimersAsync();
    expect(t.estados).toEqual(['mao', 'agarrado', 'a-espera', 'resultado']);
    expect(t.motor.leituras()).toEqual([expect.objectContaining({ lido: 9 })]);
  });

  it('parar de abanar sem ter agarrado não faz nada', () => {
    const t = montar(() => Promise.resolve([{ ...D20, valor: 9 }]));
    t.motor.definirMao([D20]);
    t.motor.atirar(0);
    expect(t.motor.estado).toBe('mao');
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

describe('mesa para muitos dados', () => {
  it('com poucos dados a câmara fica onde estava; com muitos afasta-se', () => {
    expect(mesaParaDados(1, 1).altura).toBe(16);
    expect(mesaParaDados(12, 1).altura).toBeGreaterThan(16);
    expect(mesaParaDados(12, 2).altura).toBeLessThanOrEqual(mesaParaDados(12, 1).altura);
  });

  // Mesa quase quadrada, como no telemóvel: antes disto, 12 dados quase nunca assentavam, a simulação
  // repetia-se seis vezes inteira e a app congelava.
  it.each([9, 12])('no telemóvel, %i dados acabam deitados, com a face de cima na vertical', (n) => {
    const { x, z } = mesaParaDados(n, 1);
    const tipos: TipoDado[] = ['d20', 'd6', 'd8', 'd10', 'd12', 'd4'];
    let assentou = 0;
    for (let k = 0; k < 10; k++) {
      const dados = Array.from({ length: n }, (_, i) => ({
        tipo: tipos[i % 6], q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), k + i),
        p: new THREE.Vector3(((i % 4) - 1.5) * 1.9, 3.2 + Math.floor(i / 4) * 0.6, z - 2.6 + Math.floor(i / 4) * 0.5), v: { x: 2, y: -2, z: -22 },
      }));
      const sim = simularAteAssentar(dados, { x, z });
      if (!sim.encostado) assentou++;
      dados.forEach((d, i) => expect(topo(solido(d.tipo), sim.finais[i]).alinhamento).toBeGreaterThan(0.999));
    }
    expect(assentou).toBeGreaterThanOrEqual(9);
  });
});
