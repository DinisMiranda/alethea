import { describe, expect, it } from 'vitest';
import { ApolloServer } from '@apollo/server';
import { characterBody, recursoChave } from '../src/controllers/characterController.js';
import { typeDefs, createResolvers } from '../src/graphql/schema.js';

const ficha = (resources) => ({ name: 'Nadia', system: 'Vampiro: A Máscara 5e', resources });
const r = (atual, maximo) => ({ atual, maximo });

describe('recursos por sistema', () => {
  it('aceita recursos de outros sistemas (Fome, Vontade, Sorte)', () => {
    expect(characterBody.safeParse(ficha({ vitalidade: r(6, 6), vontade: r(5, 5), fome: r(1, 5), humanidade: r(7, 10) })).success).toBe(true);
    expect(characterBody.safeParse(ficha({ pv: r(18, 24), pe: r(4, 6), san: r(20, 20) })).success).toBe(true);
  });
  it('recusa chaves perigosas ou estranhas e mais de 8 recursos', () => {
    for (const k of ['$set', 'a.b', 'PV', 'x', 'nomemuitocomprido', 'constructor', 'prototype']) expect(characterBody.safeParse(ficha({ [k]: r(1, 1) })).success, k).toBe(false);
    // __proto__ vindo da rede cai no parse: nada chega ao Mongo
    const proto = characterBody.safeParse(JSON.parse('{"name":"N","system":"Vampiro","resources":{"__proto__":{"atual":1,"maximo":1}}}'));
    expect(Object.keys(proto.data?.resources ?? {})).toEqual([]);
    const nove = Object.fromEntries('abcdefghi'.split('').map((l) => [`r${l}`, r(1, 1)]));
    expect(characterBody.safeParse(ficha(nove)).success).toBe(false);
  });
  it('o sistema é obrigatório ao criar e os atributos têm limites', () => {
    expect(characterBody.safeParse({ name: 'Sem sistema' }).success).toBe(false);
    expect(characterBody.safeParse({ ...ficha({}), attributes: { AGI: 500 } }).success).toBe(false);
    expect(characterBody.partial().safeParse({ name: 'Só o nome' }).success).toBe(true);
  });
  it('a chave do PUT /resources/:key segue a mesma regra', () => {
    expect(recursoChave.safeParse('fome').success).toBe(true);
    expect(recursoChave.safeParse('$where').success).toBe(false);
  });
});

describe('GraphQL: recursos como lista', () => {
  const nadia = {
    id: 'n1', name: 'Nadia', system: 'Vampiro: A Máscara 5e', ownerId: 'u1', attributes: new Map(),
    resources: new Map([['fome', { atual: 2, maximo: 5 }], ['vontade', { atual: 4, maximo: 5 }]]),
    skills: [], rituals: [], weapons: [],
  };
  const antiga = { ...nadia, id: 'o1', resources: { pv: { atual: 18, maximo: 24 } } };
  const service = { list: async () => [nadia], get: async (id) => (id === 'o1' ? antiga : nadia) };
  const server = new ApolloServer({ typeDefs, resolvers: createResolvers(service) });
  const run = async (query) => (await server.executeOperation({ query }, { contextValue: { user: { id: 'u1' } } })).body.singleResult;

  it('devolve recursos [{ chave, atual, maximo }] de um Map', async () => {
    const res = await run('{ character(id: "n1") { recursos { chave atual maximo } resources { pv { atual } } } }');
    expect(res.errors).toBeUndefined();
    expect(res.data.character.recursos).toEqual([{ chave: 'fome', atual: 2, maximo: 5 }, { chave: 'vontade', atual: 4, maximo: 5 }]);
    expect(res.data.character.resources.pv).toBeNull();
  });
  it('as fichas antigas (objeto) continuam a funcionar', async () => {
    const res = await run('{ character(id: "o1") { recursos { chave atual } resources { pv { atual maximo } } } }');
    expect(res.data.character.recursos).toEqual([{ chave: 'pv', atual: 18 }]);
    expect(res.data.character.resources.pv).toEqual({ atual: 18, maximo: 24 });
  });
});
