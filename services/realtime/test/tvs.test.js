import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { createAutenticar } from '../src/controllers/ligacaoController.js';
import { forbidden } from '../src/lib/errors.js';
import { vistaPara } from '../src/services/regras.js';
import { createTvService, ESPERA_MS, SESSAO_MS } from '../src/services/tvService.js';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
config.jwtPublicKey = publicKey;
const uuid = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const [CAMPANHA, RITA, TIAGO] = [uuid(1), uuid(2), uuid(3)];
const PAPEIS = { [RITA]: 'mestre', [TIAGO]: 'jogador' };

/** Repositório em memória com o mesmo contrato do tvModel. */
function memoria(agora) {
  let linhas = [];
  const vivas = () => linhas.filter((t) => t.expiraEm > agora());
  const mostrar = (t) => (t ? structuredClone({ id: t.id, campaignId: t.campaignId, mesa: t.mesa, opcoes: t.opcoes, expiraEm: t.expiraEm, ligadaEm: t.ligadaEm }) : null);
  return {
    linhas: () => linhas,
    criar: async ({ codigo, tokenHash, expiraEm, maximoAEspera }) => {
      linhas = vivas();
      if (linhas.some((t) => t.codigo === codigo) || linhas.filter((t) => t.codigo).length >= maximoAEspera) return null;
      const t = { id: crypto.randomUUID(), codigo, tokenHash, expiraEm, campaignId: null, mesa: null, opcoes: null, ligadaEm: null };
      linhas.push(t);
      return mostrar(t);
    },
    porToken: async (h) => mostrar(vivas().find((t) => t.tokenHash === h)),
    ligar: async (codigo, dados) => {
      const t = vivas().find((x) => x.codigo === codigo);
      return t ? mostrar(Object.assign(t, dados, { codigo: null, ligadaEm: new Date(agora()) })) : null;
    },
    porId: async (id) => mostrar(vivas().find((t) => t.id === id && t.campaignId)),
    daCampanha: async (id) => vivas().filter((t) => t.campaignId === id).map(mostrar),
    mudarOpcoes: async (id, opcoes) => mostrar(Object.assign(linhas.find((t) => t.id === id), { opcoes })),
    remover: async (id) => { linhas = linhas.filter((t) => t.id !== id); },
    removerDaCampanha: async (id) => { linhas = linhas.filter((t) => t.campaignId !== id); },
    removerDoMestre: async (id) => { const l = linhas.filter((t) => t.mestreId === id); linhas = linhas.filter((t) => t.mestreId !== id); return l.map((t) => t.id); },
  };
}

let agora, tvs, app, service, aoMudar, codigos;
beforeEach(() => {
  agora = Date.now();
  tvs = memoria(() => agora);
  aoMudar = vi.fn();
  codigos = ['4729', '4729', '0001'];
  service = createTvService({
    tvs, aoMudar, agora: () => agora, codigo: () => codigos.shift() ?? '9999',
    campanhas: {
      papel: async (campaignId, userId) => { if (campaignId !== CAMPANHA || !PAPEIS[userId]) throw forbidden('fora'); return PAPEIS[userId]; },
      mesa: async () => ({ nome: 'The Lost Ones', sistema: 'D&D 5e', membros: [{ nome: 'rita', papel: 'mestre' }] }),
    },
  });
  app = createApp({ service: {}, tvs: service });
});
const como = (id) => `Bearer ${jwt.sign({ username: 'x' }, privateKey, { algorithm: 'RS256', issuer: 'alethea-auth', subject: id, expiresIn: '1h' })}`;
const pedir = async () => (await request(app).post('/api/combates/tvs').expect(201)).body;
const ligar = (codigo, quem = RITA, extra = {}) => request(app).post('/api/combates/tvs/ligar').set('Authorization', como(quem)).send({ codigo, campaignId: CAMPANHA, ...extra });
const estado = (token) => request(app).get('/api/combates/tvs/estado').set('Authorization', `Bearer ${token}`);

describe('emparelhar', () => {
  it('a TV pede um código sem sessão e espera pela aprovação', async () => {
    const { codigo, token } = await pedir();
    expect(codigo).toBe('4729');
    expect((await estado(token).expect(200)).body).toMatchObject({ ligada: false, mesa: null });
    expect(JSON.stringify(tvs.linhas())).not.toContain(token); // só se guarda o resumo
  });
  it('o mestre aprova e a TV passa a saber de que mesa é', async () => {
    const { codigo, token } = await pedir();
    await ligar(codigo).expect(200);
    expect((await estado(token)).body).toMatchObject({ ligada: true, mesa: { nome: 'The Lost Ones' }, opcoes: { iniciativa: true, dados: true, vidaInimigos: false } });
  });
  it('dois pedidos nunca ficam com o mesmo código', async () => {
    expect([(await pedir()).codigo, (await pedir()).codigo]).toEqual(['4729', '0001']);
  });
  it('um código serve uma vez, e só enquanto não expira', async () => {
    const { codigo } = await pedir();
    await ligar(codigo).expect(200);
    await ligar(codigo).expect(404);
    const outra = await pedir();
    agora += ESPERA_MS + 1;
    await ligar(outra.codigo).expect(404);
    await estado(outra.token).expect(401);
  });
  it('só o mestre dessa campanha aprova; o código é validado', async () => {
    const { codigo } = await pedir();
    await ligar(codigo, TIAGO).expect(403);
    await ligar(codigo, uuid(7)).expect(403);
    await ligar('47').expect(400);
    await request(app).post('/api/combates/tvs/ligar').send({ codigo, campaignId: CAMPANHA }).expect(401);
  });
  it('com demasiadas TVs à espera, responde 503', async () => {
    tvs.criar = async () => null;
    await request(app).post('/api/combates/tvs').expect(503);
  });
});

describe('depois de ligada', () => {
  let tv, token;
  beforeEach(async () => { const p = await pedir(); token = p.token; tv = (await ligar(p.codigo)).body; });

  it('o token da TV não entra nas outras rotas', async () => {
    await request(app).get(`/api/combates?campaignId=${CAMPANHA}`).set('Authorization', `Bearer ${token}`).expect(401);
    await request(app).delete(`/api/combates/tvs/${tv.id}`).set('Authorization', `Bearer ${token}`).expect(401);
  });
  it('o mestre vê as TVs e muda o que mostram; a TV é avisada', async () => {
    const lista = await request(app).get(`/api/combates/tvs?campaignId=${CAMPANHA}`).set('Authorization', como(RITA)).expect(200);
    expect(lista.body.map((t) => t.id)).toEqual([tv.id]);
    const r = await request(app).patch(`/api/combates/tvs/${tv.id}`).set('Authorization', como(RITA)).send({ opcoes: { vidaInimigos: true } }).expect(200);
    expect(r.body.opcoes).toEqual({ iniciativa: true, dados: true, vidaInimigos: true });
    expect(aoMudar).toHaveBeenCalledWith(tv.id, { fim: false });
  });
  it('um jogador não vê, não muda nem desliga', async () => {
    const t = como(TIAGO);
    await request(app).get(`/api/combates/tvs?campaignId=${CAMPANHA}`).set('Authorization', t).expect(403);
    await request(app).patch(`/api/combates/tvs/${tv.id}`).set('Authorization', t).send({ opcoes: { dados: false } }).expect(403);
    await request(app).delete(`/api/combates/tvs/${tv.id}`).set('Authorization', t).expect(403);
  });
  it('desligada, o token deixa de valer', async () => {
    await request(app).delete(`/api/combates/tvs/${tv.id}`).set('Authorization', como(RITA)).expect(204);
    await estado(token).expect(401);
    expect(aoMudar).toHaveBeenCalledWith(tv.id, { fim: true });
  });
  it('acaba ao fim de uma sessão, e quando a conta do mestre ou a campanha desaparecem', async () => {
    const entrar = createAutenticar({}, service);
    expect(await entrar({ tv: token })).toMatchObject({ campaignId: CAMPANHA, papel: 'tv', userId: null, tvId: tv.id, expiraEm: agora + SESSAO_MS });
    agora += SESSAO_MS + 1;
    await expect(entrar({ tv: token })).rejects.toMatchObject({ status: 401 });
    agora -= SESSAO_MS + 1;
    await service.onUserDeleted(RITA);
    await expect(entrar({ tv: token })).rejects.toMatchObject({ status: 401 });
    expect(aoMudar).toHaveBeenCalledWith(tv.id, { fim: true });
  });
  it('antes de aprovada não entra em tempo real', async () => {
    const outra = await pedir();
    await expect(createAutenticar({}, service)({ tv: outra.token })).rejects.toMatchObject({ status: 401 });
  });
});

describe('o que a TV vê', () => {
  const p = (nome, extra) => ({ id: nome, nome, characterId: null, ownerId: null, recurso: null, pvAtual: 4, pvMaximo: 12, condicoes: [], visivel: true, ...extra });
  const c = { id: 'x', mestreId: RITA, turno: 'Sombra', combatentes: [p('Vex', { characterId: 'f', ownerId: TIAGO }), p('Goblin'), p('Sombra', { visivel: false })] };
  it('nunca os escondidos; os PV dos inimigos só se o mestre deixar', () => {
    const v = vistaPara(c, 'tv', null, { vidaInimigos: false });
    expect(v.combatentes.map((x) => [x.nome, x.pvAtual, x.saude])).toEqual([['Vex', 4, 'ferido'], ['Goblin', undefined, 'ferido']]);
    expect(v.turno).toBeNull();
    const w = vistaPara(c, 'tv', null, { vidaInimigos: true });
    expect(w.combatentes.map((x) => x.pvAtual)).toEqual([4, 4]);
  });
});
