import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebSocket from 'ws';
import { HttpError } from '../src/lib/errors.js';
import { CAMINHO, createTempoReal, FECHO } from '../src/ws.js';

const papeis = { rita: 'mestre', tiago: 'jogador', ana: 'jogador' };
const combate = (versao, extra = {}) => ({
  id: 'x', campaignId: 'c1', mestreId: 'rita', estado: 'ativo', ronda: 1, turno: null, versao,
  combatentes: [
    { id: 'z', nome: 'Zumbi', characterId: null, ownerId: null, recurso: null, pvAtual: 4, pvMaximo: 30, condicoes: [], visivel: true },
    { id: 's', nome: 'Sombra', characterId: null, ownerId: null, recurso: null, pvAtual: 8, pvMaximo: 8, condicoes: [], visivel: false },
  ],
  ...extra,
});

let server;
let tr;
let estado;
let abertos;
async function arrancar(opcoes = {}) {
  tr?.fechar();
  server?.close();
  tr = createTempoReal({
    estado,
    autenticar: async ({ token, campaignId }) => {
      if (token === 'avaria') throw new HttpError(503, 'em baixo');
      if (!token) throw new HttpError(401, 'sem sessão');
      if (!papeis[token]) throw new HttpError(403, 'fora');
      return { campaignId, userId: token, papel: papeis[token], expiraEm: opcoes.expiraEm };
    },
    log: { info: () => {}, warn: () => {} },
    ...opcoes,
  });
  server = http.createServer();
  tr.ligar(server);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
}
beforeEach(async () => { abertos = []; estado = vi.fn(async () => combate(1)); await arrancar(); });
afterEach(() => { for (const ws of abertos) ws.terminate(); tr.fechar(); server.close(); tr = undefined; server = undefined; });

/** Cliente que guarda o que recebe. */
function cliente(primeira, caminho = CAMINHO) {
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}${caminho}`);
  abertos.push(ws);
  const c = { ws, recebidos: [], fecho: new Promise((r) => { ws.on('close', (codigo) => r(codigo)); }) };
  ws.on('message', (m) => c.recebidos.push(JSON.parse(m)));
  ws.on('error', () => {});
  ws.on('open', () => primeira && ws.send(typeof primeira === 'string' ? primeira : JSON.stringify(primeira)));
  return c;
}
const ate = (cond) => vi.waitFor(() => { if (!cond()) throw new Error('ainda não'); }, { timeout: 2000, interval: 5 });
const entrar = async (quem, campaignId = 'c1') => { const c = cliente({ token: quem, campaignId }); await ate(() => c.recebidos.length); return c; };

describe('entrada', () => {
  it('recebe logo o combate, filtrado pelo papel', async () => {
    const [m, j] = [await entrar('rita'), await entrar('tiago')];
    expect(m.recebidos[0].combate.combatentes.map((p) => p.nome)).toEqual(['Zumbi', 'Sombra']);
    expect(j.recebidos[0]).toMatchObject({ tipo: 'combate', combate: { papel: 'jogador', versao: 1 } });
    expect(JSON.stringify(j.recebidos)).not.toMatch(/Sombra|pvAtual/);
  });
  it('sem combate aberto recebe null', async () => {
    estado.mockResolvedValue(null);
    expect((await entrar('tiago')).recebidos[0]).toEqual({ tipo: 'combate', combate: null });
  });
  it('fecha com o motivo: sem sessão, sem acesso, serviço em baixo, mensagem estranha', async () => {
    expect(await cliente({ campaignId: 'c1' }).fecho).toBe(FECHO.semSessao);
    expect(await cliente({ token: 'ze', campaignId: 'c1' }).fecho).toBe(FECHO.semAcesso);
    expect(await cliente({ token: 'avaria', campaignId: 'c1' }).fecho).toBe(FECHO.indisponivel);
    expect(await cliente('isto não é json').fecho).toBe(FECHO.semSessao);
    expect(estado).not.toHaveBeenCalled();
  });
  it('quem não se apresenta a tempo é desligado; outro caminho não abre', async () => {
    await arrancar({ esperaMs: 30 });
    expect(await cliente(null).fecho).toBe(FECHO.semSessao);
    expect(await cliente({ token: 'rita', campaignId: 'c1' }, '/outro').fecho).toBe(1006);
  });
  it('a ligação acaba quando o token expira', async () => {
    await arrancar({ expiraEm: Date.now() + 60 });
    expect(await (await entrar('rita')).fecho).toBe(FECHO.semSessao);
  });
});

describe('difusão', () => {
  it('uma mudança chega a toda a mesa, lida uma só vez, e não às outras campanhas', async () => {
    const [m, j, outra] = [await entrar('rita'), await entrar('tiago'), await entrar('ana', 'c2')];
    await ate(() => m.recebidos.length === 2); // a entrada do Tiago também a atualiza
    const antes = [outra.recebidos.length, estado.mock.calls.length];
    estado.mockResolvedValue(combate(2));
    await tr.difundir('c1');
    await ate(() => m.recebidos.at(-1).combate.versao === 2 && j.recebidos.at(-1).combate.versao === 2);
    expect(estado.mock.calls.length).toBe(antes[1] + 1);
    expect(outra.recebidos.length).toBe(antes[0]);
  });
  it('avisos a meio de um envio juntam-se num só e o último estado ganha', async () => {
    const m = await entrar('rita');
    const lidas = estado.mock.calls.length;
    let versao = 1;
    estado.mockImplementation(async () => { const v = versao; await new Promise((r) => setTimeout(r, 15)); return combate(v); });
    versao = 2; tr.difundir('c1');
    versao = 3; tr.difundir('c1');
    versao = 4; tr.difundir('c1');
    await ate(() => m.recebidos.at(-1).combate.versao === 4);
    expect(estado.mock.calls.length).toBe(lidas + 2);
    expect(m.recebidos.slice(1).map((r) => r.combate.versao)).toEqual([2, 4]);
  });
  it('se a leitura falhar, tenta outra vez', async () => {
    await arrancar({ repetirMs: 10 });
    const m = await entrar('rita');
    estado.mockRejectedValueOnce(new Error('BD em baixo')).mockResolvedValue(combate(5));
    await tr.difundir('c1');
    await ate(() => m.recebidos.at(-1).combate.versao === 5);
  });
});

describe('TV', () => {
  const comTv = (opcoes) => arrancar({ autenticar: async ({ tv, campaignId = 'c1' }) => (tv ? { campaignId, userId: null, papel: 'tv', tvId: tv, opcoes } : { campaignId, userId: 'rita', papel: 'mestre' }) });
  it('recebe os lançamentos da mesa; quem está na app não', async () => {
    await comTv({ dados: true });
    const [tv, m] = [cliente({ tv: 't1' }), cliente({ campaignId: 'c1' })];
    await ate(() => tv.recebidos.length && m.recebidos.length);
    tr.mostrarDado({ campaignId: 'c2', username: 'ze', total: 1 });
    tr.mostrarDado({ campaignId: 'c1', userId: 'u', username: 'ana', label: 'Furtividade', expression: '1d20+3', total: 17, grau: 'sucesso' });
    await ate(() => tv.recebidos.some((r) => r.tipo === 'dado'));
    expect(tv.recebidos.filter((r) => r.tipo === 'dado')).toEqual([{ tipo: 'dado', dado: { quem: 'ana', label: 'Furtividade', expression: '1d20+3', total: 17, grau: 'sucesso' } }]);
    expect(m.recebidos.some((r) => r.tipo === 'dado')).toBe(false);
  });
  it('não os recebe se o mestre os desligou', async () => {
    await comTv({ dados: false });
    const tv = cliente({ tv: 't1' });
    await ate(() => tv.recebidos.length);
    tr.mostrarDado({ campaignId: 'c1', username: 'ana', total: 17 });
    await tr.difundir('c1');
    await ate(() => tv.recebidos.length === 2);
    expect(tv.recebidos.every((r) => r.tipo === 'combate')).toBe(true);
  });
  it('volta a ligar-se quando as opções mudam e para quando é desligada', async () => {
    await comTv({});
    const [um, dois] = [cliente({ tv: 't1' }), cliente({ tv: 't2' })];
    await ate(() => um.recebidos.length && dois.recebidos.length);
    tr.mudarTv('t1', { fim: false });
    tr.mudarTv('t2', { fim: true });
    expect([await um.fecho, await dois.fecho]).toEqual([FECHO.aReiniciar, FECHO.semAcesso]);
  });
});

describe('fim da ligação', () => {
  it('quem sai da campanha é desligado, os outros ficam', async () => {
    const [m, j] = [await entrar('rita'), await entrar('tiago')];
    tr.expulsar({ campaignId: 'c1', userId: 'tiago' });
    expect(await j.fecho).toBe(FECHO.semAcesso);
    expect(m.ws.readyState).toBe(WebSocket.OPEN);
    tr.expulsar({ campaignId: 'c1' });
    expect(await m.fecho).toBe(FECHO.semAcesso);
  });
  it('uma ligação que não responde ao ping é cortada; uma viva fica', async () => {
    await arrancar({ pingMs: 40 });
    const [vivo, morto] = [await entrar('rita'), await entrar('tiago')];
    morto.ws.pong = () => {}; // deixa de responder
    morto.ws._receiver.removeAllListeners('ping');
    expect(await morto.fecho).toBe(1006);
    expect(vivo.ws.readyState).toBe(WebSocket.OPEN);
  });
  it('ao parar, manda os clientes voltar a ligar', async () => {
    const m = await entrar('rita');
    tr.fechar();
    expect(await m.fecho).toBe(FECHO.aReiniciar);
  });
});
