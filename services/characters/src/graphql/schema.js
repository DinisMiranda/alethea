/**
 * GraphQL complementa o REST: cada ecrã pede só a parte da ficha de que precisa.
 * A Home pede { id name avatarUrl }; a ficha pede recursos, perícias e rituais;
 * o serviço Dados pede só o atributo e o bónus de uma perícia.
 */
export const typeDefs = /* GraphQL */ `
  type Resource { atual: Int!, maximo: Int! }
  type Resources { pv: Resource, pe: Resource, san: Resource }
  type Recurso { chave: String!, atual: Int!, maximo: Int! }
  type Attribute { nome: String!, valor: Int! }
  type Skill { id: ID!, nome: String!, atributo: String, bonus: Int!, treinada: Boolean!, treino: Int!, outro: Int! }
  type Formula { versao: String!, expressao: String! }
  type Ritual { id: ID!, nome: String!, circulo: Int, custo: String, descricao: String, formulas: [Formula!]! }
  type Weapon { id: ID!, nome: String!, dano: String, critico: String, alcance: String, tipo: String }

  type Character {
    id: ID!
    "Dono da ficha (o serviço Dados só deixa lançar com as tuas fichas)."
    ownerId: String!
    name: String!
    system: String!
    campaignId: String
    avatarUrl: String
    descricao: String
    origin: String
    class: String
    level: Int
    attributes: [Attribute!]!
    attribute(nome: String!): Int
    resources: Resources
    "Todos os recursos da ficha, de qualquer sistema (fome, vontade, sorte…)."
    recursos: [Recurso!]!
    skills: [Skill!]!
    skill(nome: String!): Skill
    rituals: [Ritual!]!
    weapons: [Weapon!]!
  }

  type Query {
    characters(campaignId: String): [Character!]!
    character(id: ID!): Character
  }

  type Mutation {
    setResource(id: ID!, key: String!, atual: Int!): Character!
  }
`;

const mapEntries = (m) => (m instanceof Map ? [...m.entries()] : Object.entries(m ?? {}));

export function createResolvers(service) {
  return {
    Query: {
      characters: (_, { campaignId }, ctx) => service.list(ctx.user.id, campaignId, ctx.token),
      character: (_, { id }, ctx) => service.get(id, ctx.user.id, ctx.token),
    },
    Mutation: {
      setResource: (_, { id, key, atual }, ctx) => service.setResource(id, ctx.user.id, key, atual),
    },
    Character: {
      id: (c) => c.id ?? c._id?.toString(),
      attributes: (c) => mapEntries(c.attributes).map(([nome, valor]) => ({ nome, valor })),
      attribute: (c, { nome }) => (c.attributes instanceof Map ? c.attributes.get(nome) : c.attributes?.[nome]) ?? null,
      resources: (c) => Object.fromEntries(mapEntries(c.resources)),
      recursos: (c) => mapEntries(c.resources).map(([chave, r]) => ({ chave, atual: r.atual, maximo: r.maximo })),
      skill: (c, { nome }) => c.skills.find((s) => s.nome.toLowerCase() === nome.toLowerCase()) ?? null,
    },
    // Fichas antigas não têm treino nem outro: contam como 0.
    Skill: { id: (s) => s._id?.toString() ?? s.id, treino: (s) => s.treino ?? 0, outro: (s) => s.outro ?? 0 },
    Weapon: { id: (w) => w._id?.toString() ?? w.id },
    Ritual: {
      id: (r) => r._id?.toString() ?? r.id,
      formulas: (r) => mapEntries(r.formulas).map(([versao, expressao]) => ({ versao, expressao })),
    },
  };
}
