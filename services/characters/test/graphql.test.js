import { describe, expect, it } from 'vitest';
import { ApolloServer } from '@apollo/server';
import { typeDefs, createResolvers } from '../src/graphql/schema.js';

const chiaki = {
  id: 'c1', name: 'Chiaki', system: 'ordem-paranormal', ownerId: 'u1',
  attributes: new Map([['AGI', 2], ['INT', 3]]),
  resources: { pv: { atual: 18, maximo: 24 } },
  skills: [{ _id: 's1', nome: 'Percepção', atributo: 'PRE', bonus: 5, treinada: true }],
  rituals: [{ _id: 'r1', nome: 'Decadência', formulas: new Map([['Normal', '2d8+2'], ['Discente', '3d8+3']]) }],
  weapons: [],
};
const service = { list: async () => [chiaki], get: async () => chiaki };
const server = new ApolloServer({ typeDefs, resolvers: createResolvers(service) });
const run = async (query) => {
  const res = await server.executeOperation({ query }, { contextValue: { user: { id: 'u1' } } });
  return res.body.singleResult;
};

describe('GraphQL de personagens', () => {
  it('a Home pede só nome e id', async () => {
    const r = await run('{ characters { id name } }');
    expect(r.errors).toBeUndefined();
    expect(r.data).toEqual({ characters: [{ id: 'c1', name: 'Chiaki' }] });
  });

  it('o serviço Dados pede atributo e perícia de uma vez', async () => {
    const r = await run('{ character(id: "c1") { attribute(nome: "INT") skill(nome: "percepção") { bonus } rituals { formulas { versao expressao } } } }');
    expect(r.data.character).toEqual({
      attribute: 3,
      skill: { bonus: 5 },
      rituals: [{ formulas: [{ versao: 'Normal', expressao: '2d8+2' }, { versao: 'Discente', expressao: '3d8+3' }] }],
    });
  });

  it('as perícias trazem treino e outro (0 nas fichas antigas) e a história não existe no esquema', async () => {
    const r = await run('{ character(id: "c1") { skills { bonus treino outro } } }');
    expect(r.data.character.skills).toEqual([{ bonus: 5, treino: 0, outro: 0 }]);
    const h = await run('{ character(id: "c1") { historia } }');
    expect(h.errors?.[0].message).toMatch(/historia/);
  });
});
