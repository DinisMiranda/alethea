import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { esperaReligar, ligarCombate } from './combateAoVivo';

class Falso {
  static abertos: Falso[] = [];
  enviado: string[] = [];
  fechado = false;
  onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void; onerror?: () => void;
  constructor(public url: string) { Falso.abertos.push(this); }
  send(t: string) { this.enviado.push(t); }
  close() { this.fechado = true; }
}

function ligar() {
  const aoReceber = vi.fn(), aoLancar = vi.fn(), aoMudarEstado = vi.fn(), aoParar = vi.fn();
  const desligar = ligarCombate({ apiUrl: 'https://alethea.test', apresentacao: { token: 't', campaignId: 'k1' }, aoReceber, aoLancar, aoMudarEstado, aoParar, criar: (u) => new Falso(u) as unknown as WebSocket });
  return { aoLancar, aoReceber, aoMudarEstado, aoParar, desligar };
}

describe('ligação ao combate', () => {
  beforeEach(() => { Falso.abertos = []; vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('apresenta-se na primeira mensagem, com o token fora do URL', () => {
    ligar();
    const ws = Falso.abertos[0];
    ws.onopen?.();
    expect(ws.url).toBe('wss://alethea.test/api/combates/ws');
    expect(JSON.parse(ws.enviado[0])).toEqual({ token: 't', campaignId: 'k1' });
  });

  it('só se dá como ligada quando chega o combate, e ignora o que não percebe', () => {
    const l = ligar();
    const ws = Falso.abertos[0];
    ws.onopen?.();
    ws.onmessage?.({ data: 'não é JSON' });
    expect(l.aoMudarEstado).not.toHaveBeenCalled();
    ws.onmessage?.({ data: '{"tipo":"combate","combate":null}' });
    expect(l.aoMudarEstado).toHaveBeenLastCalledWith(true);
    expect(l.aoReceber).toHaveBeenCalledWith(null);
  });

  it('entrega os lançamentos à parte do combate', () => {
    const l = ligar();
    const dado = { quem: 'ana', label: null, expression: '1d20', total: 9, grau: null };
    Falso.abertos[0].onmessage?.({ data: JSON.stringify({ tipo: 'dado', dado }) });
    expect(l.aoLancar).toHaveBeenCalledWith(dado);
    expect(l.aoReceber).not.toHaveBeenCalled();
  });

  it('volta a ligar quando cai', () => {
    const l = ligar();
    Falso.abertos[0].onclose?.({ code: 1012 });
    expect(l.aoMudarEstado).toHaveBeenLastCalledWith(false);
    vi.advanceTimersByTime(1100);
    expect(Falso.abertos).toHaveLength(2);
  });

  it.each([4401, 4403])('não insiste depois de um fecho %i', (code) => {
    const l = ligar();
    Falso.abertos[0].onclose?.({ code });
    vi.advanceTimersByTime(60_000);
    expect(Falso.abertos).toHaveLength(1);
    expect(l.aoParar).toHaveBeenCalledWith(code);
  });

  it('desligar fecha a ligação e cancela a tentativa seguinte', () => {
    const l = ligar();
    Falso.abertos[0].onclose?.({ code: 1006 });
    l.desligar();
    vi.advanceTimersByTime(60_000);
    expect(Falso.abertos).toHaveLength(1);
  });

  it('espera cada vez mais, até 30 segundos', () => {
    expect([0, 1, 2, 10].map((n) => esperaReligar(n, 1))).toEqual([1000, 2000, 4000, 30_000]);
    expect(esperaReligar(0, 0)).toBe(750);
  });
});
