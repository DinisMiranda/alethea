import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createCharacterService } from '../src/services/characterService.js';

const C1 = '11111111-1111-4111-8111-111111111111';
const C2 = '22222222-2222-4222-8222-222222222222';
const VEX = 'a'.repeat(24);
const SOLTA = 'b'.repeat(24);

describe('rotas internas (mesa de combate)', () => {
  let app;
  let fichas;
  let service;
  const eventos = [];
  beforeEach(async () => {
    fichas = {
      [VEX]: { id: VEX, name: 'Vex', ownerId: 'u1', campaignId: C1, historia: 'segredo', resources: new Map([['pv', { atual: 18, maximo: 20 }]]) },
      [SOLTA]: { id: SOLTA, name: 'Nuno', ownerId: 'u2', resources: { pv: { atual: 5, maximo: 5 } } },
    };
    const characters = {
      list: async (f) => f._id.$in.map((id) => fichas[id]).filter(Boolean),
      findById: async (id) => fichas[id] ?? null,
      update: async (id, dados) => {
        for (const [caminho, valor] of Object.entries(dados)) fichas[id].resources.get(caminho.split('.')[1]).atual = valor;
        return fichas[id];
      },
    };
    eventos.length = 0;
    service = createCharacterService({ characters, events: { publish: (tipo, dados) => eventos.push([tipo, dados]) } });
    app = await createApp({ service });
  });

  it('o resumo traz os recursos e nunca a história', async () => {
    const res = await request(app).get(`/internal/characters?ids=${VEX},${SOLTA},${'c'.repeat(24)}`);
    expect(res.body).toEqual([
      { id: VEX, name: 'Vex', ownerId: 'u1', campaignId: C1, resources: { pv: { atual: 18, maximo: 20 } } },
      { id: SOLTA, name: 'Nuno', ownerId: 'u2', campaignId: null, resources: { pv: { atual: 5, maximo: 5 } } },
    ]);
  });

  it('grava os PV entre 0 e o máximo', async () => {
    const put = (atual) => request(app).put(`/internal/characters/${VEX}/resources/pv`).send({ campaignId: C1, atual });
    expect((await put(7)).body).toEqual({ atual: 7, maximo: 20 });
    expect((await put(99)).body.atual).toBe(20);
    expect((await put(-3)).body.atual).toBe(0);
  });

  it('não mexe numa ficha de outra campanha, solta ou sem esse recurso', async () => {
    const put = (id, campaignId, key = 'pv') => request(app).put(`/internal/characters/${id}/resources/${key}`).send({ campaignId, atual: 1 });
    expect((await put(VEX, C2)).status).toBe(404);
    expect((await put(SOLTA, C1)).status).toBe(404);
    expect((await put(VEX, C1, 'mana')).status).toBe(404);
    expect(fichas[VEX].resources.get('pv').atual).toBe(18);
  });

  it('mudar os PV pela ficha avisa a mesa; pelo combate não, porque o combate já avisa', async () => {
    await service.setResource(VEX, 'u1', 'pv', 9);
    expect(eventos).toEqual([['personagem.recurso', { campaignId: C1, characterId: VEX }]]);
    await request(app).put(`/internal/characters/${VEX}/resources/pv`).send({ campaignId: C1, atual: 4 });
    expect(eventos).toHaveLength(1);
  });

  it('valida os identificadores', async () => {
    expect((await request(app).get('/internal/characters?ids=x')).status).toBe(400);
    expect((await request(app).get('/internal/characters')).status).toBe(400);
  });
});
