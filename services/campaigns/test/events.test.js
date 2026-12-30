import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { createEvents } from '../src/lib/events.js';

const logSilencioso = { info: () => {}, warn: () => {}, error: () => {} };

function ligacaoFalsa({ confirmar = null } = {}) {
  const conn = new EventEmitter();
  const ch = new EventEmitter();
  Object.assign(ch, {
    publicados: [],
    filas: [],
    consumidores: {},
    assertExchange: vi.fn(async () => {}),
    assertQueue: vi.fn(async (q) => { ch.filas.push(q); }),
    bindQueue: vi.fn(async () => {}),
    consume: vi.fn(async (q, fn) => { ch.consumidores[q] = fn; }),
    publish: vi.fn((ex, key, buf, opts, cb) => {
      ch.publicados.push({ key, msg: JSON.parse(buf.toString()) });
      queueMicrotask(() => cb?.(confirmar));
    }),
    ack: vi.fn(),
    nack: vi.fn(),
  });
  conn.createConfirmChannel = vi.fn(async () => ch);
  conn.close = vi.fn(async () => {});
  return { conn, ch };
}

const esperarAte = async (cond) => {
  for (let i = 0; i < 50 && !cond(); i++) await new Promise((r) => setTimeout(r, 2));
};

const mensagem = (corpo, redelivered = false) => ({ content: Buffer.from(JSON.stringify(corpo)), fields: { redelivered } });

describe('eventos com religação', () => {
  it('sem URL, publish não falha e não liga', async () => {
    const connect = vi.fn();
    const ev = createEvents({ url: undefined, connect, log: logSilencioso });
    await ev.connect();
    ev.publish('x.y', {});
    expect(connect).not.toHaveBeenCalled();
  });

  it('volta a ligar, refaz as subscrições e envia os eventos pendentes', async () => {
    const primeira = ligacaoFalsa();
    const segunda = ligacaoFalsa();
    const ligacoes = [primeira, segunda];
    const connect = vi.fn(async () => ligacoes.shift().conn);
    const ev = createEvents({ url: 'amqp://x', connect, log: logSilencioso, esperaMs: 1 });

    await ev.connect();
    await ev.subscribe('fila.a', ['a.*'], async () => {});
    ev.publish('a.um', { n: 1 });
    expect(primeira.ch.publicados.map((p) => p.key)).toEqual(['a.um']);

    primeira.conn.emit('close');
    expect(primeira.conn.close).toHaveBeenCalled(); // a ligação antiga não fica aberta
    ev.publish('a.dois', { n: 2 }); // fica pendente enquanto religa
    await esperarAte(() => segunda.ch.publicados.length > 0);

    expect(connect).toHaveBeenCalledTimes(2);
    expect(segunda.ch.filas).toEqual(['fila.a']);
    expect(segunda.ch.publicados.map((p) => p.msg.payload)).toEqual([{ n: 2 }]);
    ev.parar();
  });

  it('uma fila por réplica é temporária e tem um nome novo em cada ligação', async () => {
    const ligacoes = [ligacaoFalsa(), ligacaoFalsa()];
    const [a, b] = ligacoes;
    const ev = createEvents({ url: 'amqp://x', connect: async () => ligacoes.shift().conn, log: logSilencioso, esperaMs: 1 });
    await ev.connect();
    await ev.subscribe('fila.b', ['b.*'], async () => {}, { porReplica: true });
    a.conn.emit('close');
    await esperarAte(() => b.ch.filas.length > 0);
    expect(a.ch.filas[0]).toMatch(/^fila\.b\../);
    expect(b.ch.filas[0]).not.toBe(a.ch.filas[0]);
    expect(b.ch.assertQueue).toHaveBeenCalledWith(b.ch.filas[0], expect.objectContaining({ exclusive: true, durable: false }));
    ev.parar();
  });

  it('continua a tentar quando o broker ainda não está pronto', async () => {
    const ok = ligacaoFalsa();
    let falhas = 2;
    const connect = vi.fn(async () => {
      if (falhas-- > 0) throw new Error('ECONNREFUSED');
      return ok.conn;
    });
    const ev = createEvents({ url: 'amqp://x', connect, log: logSilencioso, esperaMs: 1 });
    await ev.connect();
    expect(connect).toHaveBeenCalledTimes(3);
    ev.publish('b.um', {});
    expect(ok.ch.publicados).toHaveLength(1);
    ev.parar();
  });

  it('não fica preso numa ligação que nunca responde', async () => {
    const ok = ligacaoFalsa();
    let primeira = true;
    const connect = vi.fn(() => {
      if (primeira) { primeira = false; return new Promise(() => {}); } // pendurada para sempre
      return Promise.resolve(ok.conn);
    });
    const ev = createEvents({ url: 'amqp://x', connect, log: logSilencioso, esperaMs: 1, limiteMs: 10 });
    await ev.connect();
    expect(connect).toHaveBeenCalledTimes(2);
    ev.publish('c.um', {});
    expect(ok.ch.publicados).toHaveLength(1);
    ev.parar();
  });

  it('fecha a ligação se o canal não abrir, e tenta de novo', async () => {
    const ma = ligacaoFalsa();
    ma.conn.createConfirmChannel = vi.fn(async () => { throw new Error('ACCESS_REFUSED'); });
    const boa = ligacaoFalsa();
    const ligacoes = [ma, boa];
    const ev = createEvents({ url: 'amqp://x', connect: async () => ligacoes.shift().conn, log: logSilencioso, esperaMs: 1 });
    await ev.connect();
    expect(ma.conn.close).toHaveBeenCalled();
    ev.publish('d.um', {});
    expect(boa.ch.publicados).toHaveLength(1);
    ev.parar();
  });

  it('um erro no canal não termina o processo (há listener) e leva a religar', async () => {
    const primeira = ligacaoFalsa();
    const segunda = ligacaoFalsa();
    const ligacoes = [primeira, segunda];
    const connect = vi.fn(async () => ligacoes.shift().conn);
    const ev = createEvents({ url: 'amqp://x', connect, log: logSilencioso, esperaMs: 1 });
    await ev.connect();
    expect(() => primeira.ch.emit('error', new Error('PRECONDITION_FAILED'))).not.toThrow();
    primeira.ch.emit('close');
    await esperarAte(() => connect.mock.calls.length === 2);
    expect(connect).toHaveBeenCalledTimes(2);
    ev.parar();
  });

  it('um evento que o broker não confirma volta aos pendentes e é reenviado ao religar', async () => {
    const primeira = ligacaoFalsa({ confirmar: new Error('nack') });
    const segunda = ligacaoFalsa();
    const ligacoes = [primeira, segunda];
    const ev = createEvents({ url: 'amqp://x', connect: async () => ligacoes.shift().conn, log: logSilencioso, esperaMs: 1 });
    await ev.connect();
    ev.publish('e.um', { n: 1 });
    await new Promise((r) => setTimeout(r, 5));
    primeira.conn.emit('close');
    await esperarAte(() => segunda.ch.publicados.length > 0);
    expect(segunda.ch.publicados.map((p) => p.key)).toEqual(['e.um']);
    ev.parar();
  });

  it('se o handler falhar, a mensagem volta à fila uma vez e depois é descartada', async () => {
    const { conn, ch } = ligacaoFalsa();
    const ev = createEvents({ url: 'amqp://x', connect: async () => conn, log: logSilencioso });
    await ev.connect();
    await ev.subscribe('fila.f', ['f.*'], async () => { throw new Error('Mongo a mudar de primário'); });
    const m1 = mensagem({ type: 'f.um' });
    const m2 = mensagem({ type: 'f.um' }, true);
    await ch.consumidores['fila.f'](m1);
    await ch.consumidores['fila.f'](m2);
    expect(ch.nack).toHaveBeenNthCalledWith(1, m1, false, true);
    expect(ch.nack).toHaveBeenNthCalledWith(2, m2, false, false);
    ev.parar();
  });

  it('ack num canal que fechou não rebenta', async () => {
    const { conn, ch } = ligacaoFalsa();
    ch.ack = vi.fn(() => { throw new Error('Channel closed'); });
    const ev = createEvents({ url: 'amqp://x', connect: async () => conn, log: logSilencioso });
    await ev.connect();
    await ev.subscribe('fila.g', ['g.*'], async () => {});
    await expect(ch.consumidores['fila.g'](mensagem({ type: 'g.um' }))).resolves.toBeUndefined();
    ev.parar();
  });
});
