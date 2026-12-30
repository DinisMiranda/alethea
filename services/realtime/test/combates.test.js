import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { forbidden, HttpError } from '../src/lib/errors.js';
import { createCombateService } from '../src/services/combateService.js';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
config.jwtPublicKey = publicKey;

const uuid = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const CAMPANHA = uuid(1);
const [RITA, TIAGO, ANA, ZE] = [uuid(2), uuid(3), uuid(4), uuid(5)];
const PAPEIS = { [RITA]: 'mestre', [TIAGO]: 'jogador', [ANA]: 'jogador' };
const [VEX, LIA, FORA, VAMPIRA] = ['a', 'b', 'c', 'd'].map((l) => l.repeat(24));

/** Repositório em memória com o mesmo contrato do combateModel. */
function memoria() {
  const guardados = new Map();
  const copia = (c) => (c ? structuredClone(c) : null);
  return {
    guardados,
    criar: async (campaignId, mestreId) => {
      if ([...guardados.values()].some((c) => c.campaignId === campaignId && c.estado !== 'terminado')) return null;
      const c = { id: crypto.randomUUID(), campaignId, mestreId, estado: 'preparar', ronda: 0, turno: null, versao: 1, combatentes: [] };
      guardados.set(c.id, c);
      return copia(c);
    },
    porId: async (id) => copia(guardados.get(id)),
    abertoDaCampanha: async (id) => copia([...guardados.values()].find((c) => c.campaignId === id && c.estado !== 'terminado')),
    alterar: async (id, mudar) => {
      const c = copia(guardados.get(id));
      if (!c) return null;
      await mudar(c);
      c.versao += 1;
      guardados.set(id, c);
      return copia(c);
    },
    comFichasDe: async (userId, campaignId) => [...guardados.values()]
      .filter((c) => (!campaignId || c.campaignId === campaignId) && c.combatentes.some((p) => p.ownerId === userId)).map((c) => c.id),
    removerDaCampanha: async (id) => { for (const c of guardados.values()) if (c.campaignId === id) guardados.delete(c.id); },
    removerDoMestre: async (id) => {
      const meus = [...guardados.values()].filter((c) => c.mestreId === id);
      for (const c of meus) guardados.delete(c.id);
      return meus.map((c) => c.campaignId);
    },
  };
}

let app;
let service;
let combates;
let fichas;
let dadosFichas;
let avisar;
beforeEach(() => {
  combates = memoria();
  dadosFichas = {
    [VEX]: { id: VEX, name: 'Vex', ownerId: TIAGO, campaignId: CAMPANHA, resources: { pe: { atual: 1, maximo: 1 }, pv: { atual: 18, maximo: 18 } } },
    [LIA]: { id: LIA, name: 'Lia', ownerId: ANA, campaignId: CAMPANHA, resources: {} },
    [VAMPIRA]: { id: VAMPIRA, name: 'Nadia', ownerId: ANA, campaignId: CAMPANHA, resources: { vitalidade: { atual: 5, maximo: 6 } } },
    [FORA]: { id: FORA, name: 'Bruno', ownerId: ANA, campaignId: uuid(9), resources: { pv: { atual: 9, maximo: 9 } } },
  };
  fichas = {
    ler: vi.fn(async (ids) => ids.map((id) => dadosFichas[id]).filter(Boolean).map((f) => structuredClone(f))),
    guardarRecurso: vi.fn(async ({ characterId, recurso, atual }) => {
      const r = dadosFichas[characterId].resources[recurso];
      r.atual = Math.max(0, Math.min(atual, r.maximo));
      return { ...r };
    }),
  };
  const campanhas = { papel: async (c, u) => { if (c !== CAMPANHA || !PAPEIS[u]) throw forbidden(); return PAPEIS[u]; } };
  avisar = vi.fn();
  service = createCombateService({ combates, campanhas, fichas, avisar, aleatorio: () => 10, log: { warn: vi.fn() } });
  app = createApp({ service });
});

const pedir = (metodo, caminho, quem, corpo) => {
  const token = jwt.sign({ username: 'x' }, privateKey, { algorithm: 'RS256', issuer: 'alethea-auth', subject: quem });
  const r = request(app)[metodo](`/api/combates${caminho}`).set('Authorization', `Bearer ${token}`);
  return corpo ? r.send(corpo) : r;
};
/** Combate com a Vex (do Tiago), um zumbi à vista e uma sombra escondida. */
async function comMesa() {
  const { body: c } = await pedir('post', '', RITA, { campaignId: CAMPANHA });
  const { body } = await pedir('post', `/${c.id}/combatentes`, RITA, {
    versao: 1,
    combatentes: [{ characterId: VEX, iniciativa: 15 }, { nome: 'Zumbi', pvMaximo: 30, iniciativa: 12 }, { nome: 'Sombra', visivel: false, pvMaximo: 8 }],
  });
  const de = (nome) => body.combatentes.find((p) => p.nome === nome).id;
  return { id: c.id, versao: body.versao, vex: de('Vex'), zumbi: de('Zumbi'), sombra: de('Sombra') };
}

describe('abrir e ver', () => {
  it('sem sessão dá 401', async () => {
    expect((await request(app).get(`/api/combates?campaignId=${CAMPANHA}`)).status).toBe(401);
  });
  it('só o mestre abre, e um de cada vez', async () => {
    expect((await pedir('post', '', TIAGO, { campaignId: CAMPANHA })).status).toBe(403);
    expect((await pedir('post', '', ZE, { campaignId: CAMPANHA })).status).toBe(403);
    const res = await pedir('post', '', RITA, { campaignId: CAMPANHA });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ estado: 'preparar', ronda: 0, turno: null, versao: 1, combatentes: [], papel: 'mestre' });
    expect((await pedir('post', '', RITA, { campaignId: CAMPANHA })).status).toBe(409);
  });
  it('os membros veem o combate aberto; sem combate vem null; quem é de fora recebe 403', async () => {
    expect((await pedir('get', `?campaignId=${CAMPANHA}`, TIAGO)).body).toEqual({ combate: null });
    await comMesa();
    const { body } = await pedir('get', `?campaignId=${CAMPANHA}`, TIAGO);
    expect(body.combate.combatentes.map((p) => p.nome)).toEqual(['Vex', 'Zumbi']);
    expect((await pedir('get', `?campaignId=${CAMPANHA}`, ZE)).status).toBe(403);
    expect((await pedir('get', '', TIAGO)).status).toBe(400);
  });
  it('mostra os PV atuais da ficha, mudados fora do combate', async () => {
    await comMesa();
    dadosFichas[VEX].resources.pv.atual = 3;
    const { body } = await pedir('get', `?campaignId=${CAMPANHA}`, RITA);
    expect(body.combate.combatentes[0]).toMatchObject({ nome: 'Vex', pvAtual: 3 });
  });
  it('com o Personagens em baixo mostra os últimos PV conhecidos', async () => {
    await comMesa();
    fichas.ler.mockRejectedValue(new HttpError(503, 'em baixo'));
    const res = await pedir('get', `?campaignId=${CAMPANHA}`, RITA);
    expect(res.status).toBe(200);
    expect(res.body.combate.combatentes[0].pvAtual).toBe(18);
  });
});

describe('combatentes', () => {
  it('usa PV ou Vitalidade da ficha; sem nenhum, entra sem PV', async () => {
    const { body: c } = await pedir('post', '', RITA, { campaignId: CAMPANHA });
    const { body } = await pedir('post', `/${c.id}/combatentes`, RITA, { versao: 1, combatentes: [{ characterId: VEX }, { characterId: VAMPIRA }, { characterId: LIA }] });
    expect(body.combatentes.map((p) => [p.nome, p.pvAtual, p.pvMaximo])).toEqual([['Vex', 18, 18], ['Nadia', 5, 6], ['Lia', null, null]]);
    const lia = body.combatentes[2].id;
    expect((await pedir('patch', `/${c.id}/combatentes/${lia}`, RITA, { versao: 2, pvAtual: 1 })).status).toBe(400);
  });
  it('recusa fichas de outra campanha, repetidas e pedidos mal formados', async () => {
    const m = await comMesa();
    const juntar = (combatentes) => pedir('post', `/${m.id}/combatentes`, RITA, { versao: m.versao, combatentes });
    expect((await juntar([{ characterId: FORA }])).status).toBe(400);
    expect((await juntar([{ characterId: VEX }])).status).toBe(409);
    expect((await juntar([])).status).toBe(400);
    expect((await juntar([{ nome: 'X', characterId: VEX }])).status).toBe(400);
    expect(combates.guardados.get(m.id).versao).toBe(m.versao);
  });
  it('o mestre tira combatentes', async () => {
    const m = await comMesa();
    const res = await pedir('delete', `/${m.id}/combatentes/${m.zumbi}?versao=${m.versao}`, RITA);
    expect(res.body.combatentes.map((p) => p.nome)).toEqual(['Vex', 'Sombra']);
    expect((await pedir('delete', `/${m.id}/combatentes/${m.zumbi}`, RITA)).status).toBe(400);
  });
});

describe('PV e condições', () => {
  const mudar = (m, cid, quem, corpo) => pedir('patch', `/${m.id}/combatentes/${cid}`, quem, { versao: m.versao, ...corpo });

  it('o jogador muda os PV da sua ficha, que ficam no serviço Personagens', async () => {
    const m = await comMesa();
    const res = await mudar(m, m.vex, TIAGO, { pvAtual: 11 });
    expect(res.status).toBe(200);
    expect(res.body.combatentes[0].pvAtual).toBe(11);
    expect(dadosFichas[VEX].resources.pv.atual).toBe(11);
  });
  it('o jogador não muda mais nada nem mexe nos outros', async () => {
    const m = await comMesa();
    expect((await mudar(m, m.vex, ANA, { pvAtual: 1 })).status).toBe(403);
    expect((await mudar(m, m.zumbi, TIAGO, { pvAtual: 1 })).status).toBe(403);
    expect((await mudar(m, m.vex, TIAGO, { condicoes: ['Caído'] })).status).toBe(403);
    expect((await mudar(m, m.vex, TIAGO, { pvAtual: 1, visivel: false })).status).toBe(403);
    expect((await mudar(m, m.sombra, TIAGO, { pvAtual: 1 })).status).toBe(404); // não revela que existe
    expect((await mudar(m, m.vex, ZE, { pvAtual: 1 })).status).toBe(403);
    expect(fichas.guardarRecurso).not.toHaveBeenCalled();
    expect(combates.guardados.get(m.id).versao).toBe(m.versao);
  });
  it('o mestre muda PV de todos, condições e visibilidade', async () => {
    const m = await comMesa();
    let res = await mudar(m, m.vex, RITA, { pvAtual: 5 });
    expect(dadosFichas[VEX].resources.pv.atual).toBe(5);
    res = await mudar({ ...m, versao: res.body.versao }, m.sombra, RITA, { pvAtual: 99, visivel: true, condicoes: ['Agarrado', ' agarrado ', 'Cego'] });
    expect(res.body.combatentes.find((p) => p.id === m.sombra)).toMatchObject({ pvAtual: 8, visivel: true, condicoes: ['Agarrado', 'Cego'] });
    expect((await mudar({ ...m, versao: res.body.versao }, m.vex, RITA, {})).status).toBe(400);
  });
  it('se a ficha não gravar, o combate também não muda', async () => {
    const m = await comMesa();
    fichas.guardarRecurso.mockRejectedValue(new HttpError(503, 'em baixo'));
    expect((await mudar(m, m.vex, RITA, { pvAtual: 1, condicoes: ['Caído'] })).status).toBe(503);
    expect(combates.guardados.get(m.id)).toMatchObject({ versao: m.versao });
    expect(combates.guardados.get(m.id).combatentes[0]).toMatchObject({ pvAtual: 18, condicoes: [] });
  });
});

describe('versões', () => {
  it('uma escrita com versão antiga dá 409, diz a versão atual e não chega à ficha', async () => {
    const m = await comMesa();
    const turno = await pedir('post', `/${m.id}/turno`, RITA, { versao: m.versao });
    expect(turno.body).toMatchObject({ estado: 'ativo', ronda: 1, turno: m.vex, versao: m.versao + 1 });
    const res = await pedir('patch', `/${m.id}/combatentes/${m.vex}`, TIAGO, { versao: m.versao, pvAtual: 1 });
    expect(res.status).toBe(409);
    expect(res.body.details).toEqual({ versao: m.versao + 1 });
    expect(fichas.guardarRecurso).not.toHaveBeenCalled();
  });
  it('sem versão dá 400; um combate que não existe dá 404', async () => {
    const m = await comMesa();
    expect((await pedir('post', `/${m.id}/turno`, RITA, {})).status).toBe(400);
    expect((await pedir('post', `/${uuid(8)}/turno`, RITA, { versao: 1 })).status).toBe(404);
  });
});

describe('iniciativa, turnos e fim', () => {
  it('só o mestre lança, passa o turno, junta, tira e termina', async () => {
    const m = await comMesa();
    const { versao } = m;
    const respostas = await Promise.all([
      pedir('post', `/${m.id}/iniciativa`, TIAGO, { versao }),
      pedir('post', `/${m.id}/turno`, TIAGO, { versao }),
      pedir('post', `/${m.id}/terminar`, TIAGO, { versao }),
      pedir('post', `/${m.id}/combatentes`, TIAGO, { versao, combatentes: [{ nome: 'X' }] }),
      pedir('delete', `/${m.id}/combatentes/${m.zumbi}?versao=${versao}`, TIAGO),
    ]);
    expect(respostas.map((r) => r.status)).toEqual([403, 403, 403, 403, 403]);
  });
  it('lança com bónus ou escreve os valores', async () => {
    const m = await comMesa();
    const lancado = await pedir('post', `/${m.id}/iniciativa`, RITA, { versao: m.versao, bonus: { [m.sombra]: 5 } });
    expect(lancado.body.combatentes.map((p) => [p.nome, p.iniciativa])).toEqual([['Sombra', 15], ['Vex', 10], ['Zumbi', 10]]);
    const escrito = await pedir('post', `/${m.id}/iniciativa`, RITA, { versao: lancado.body.versao, valores: { [m.zumbi]: 70 } });
    expect(escrito.body.combatentes[0].nome).toBe('Zumbi');
    expect((await pedir('post', `/${m.id}/iniciativa`, RITA, { versao: escrito.body.versao, valores: {}, bonus: {} })).status).toBe(400);
  });
  it('terminar guarda os PV finais, fecha as escritas e deixa abrir outro', async () => {
    const m = await comMesa();
    dadosFichas[VEX].resources.pv.atual = 2;
    const fim = await pedir('post', `/${m.id}/terminar`, RITA, { versao: m.versao });
    expect(fim.body).toMatchObject({ estado: 'terminado', turno: null });
    expect(combates.guardados.get(m.id).combatentes[0].pvAtual).toBe(2);
    expect((await pedir('post', `/${m.id}/turno`, RITA, { versao: fim.body.versao })).status).toBe(409);
    expect((await pedir('get', `?campaignId=${CAMPANHA}`, RITA)).body.combate).toBeNull();
    expect((await pedir('post', '', RITA, { campaignId: CAMPANHA })).status).toBe(201);
  });
});

describe('avisos em tempo real', () => {
  it('cada escrita avisa a campanha uma vez; uma escrita recusada não avisa', async () => {
    const m = await comMesa();
    expect(avisar.mock.calls).toEqual([[CAMPANHA], [CAMPANHA]]); // abrir e juntar
    await pedir('post', `/${m.id}/turno`, RITA, { versao: 1 });
    await pedir('post', `/${m.id}/turno`, TIAGO, { versao: m.versao });
    expect(avisar).toHaveBeenCalledTimes(2);
    await pedir('post', `/${m.id}/turno`, RITA, { versao: m.versao });
    expect(avisar).toHaveBeenCalledTimes(3);
    await service.onUserDeleted(RITA);
    expect(avisar).toHaveBeenCalledTimes(4);
  });
});

describe('eventos', () => {
  it('quem sai da campanha sai do combate, e a vez passa', async () => {
    const m = await comMesa();
    await pedir('post', `/${m.id}/turno`, RITA, { versao: m.versao });
    await service.onMemberRemoved(CAMPANHA, TIAGO);
    expect(combates.guardados.get(m.id)).toMatchObject({ turno: m.zumbi, versao: m.versao + 2 });
  });
  it('campanha ou conta do mestre apagadas levam os combates', async () => {
    await comMesa();
    await service.onCampaignDeleted(uuid(9));
    expect(combates.guardados.size).toBe(1);
    await service.onUserDeleted(TIAGO);
    expect([...combates.guardados.values()][0].combatentes.map((p) => p.nome)).toEqual(['Zumbi', 'Sombra']);
    await service.onUserDeleted(RITA);
    expect(combates.guardados.size).toBe(0);
  });
});
