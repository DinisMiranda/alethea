const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const p = (name) => ({ in: 'path', name, required: true, schema: { type: 'string' } });
const list = { in: 'path', name: 'list', required: true, schema: { type: 'string', enum: ['skills', 'rituals', 'weapons'] } };

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Alethea · Personagens', version: '0.1.0', description: 'Fichas de personagem (REST). Para consultas à medida há GraphQL em POST /api/characters/graphql.' },
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Skill: {
        type: 'object',
        required: ['nome'],
        description: 'Com treino e/ou outro, o bónus é calculado (treino + outro) e treinada = treino > 0.',
        properties: {
          id: { type: 'string' }, nome: { type: 'string', example: 'Ocultismo' }, atributo: { type: 'string', example: 'INT' },
          treino: { type: 'integer', minimum: 0, maximum: 99, example: 5 }, outro: { type: 'integer', minimum: -99, maximum: 99, example: 2 },
          bonus: { type: 'integer', example: 7 }, treinada: { type: 'boolean', example: true },
        },
      },
      Character: {
        type: 'object',
        properties: {
          id: { type: 'string' }, name: { type: 'string', example: 'Chiaki' }, system: { type: 'string', example: 'ordem-paranormal' }, campaignId: { type: 'string' },
          origin: { type: 'string', example: 'Acadêmico' }, class: { type: 'string', example: 'Ocultista' }, level: { type: 'integer', example: 5 },
          attributes: { type: 'object', additionalProperties: { type: 'integer' }, example: { AGI: 2, FOR: 1, INT: 3, PRE: 2, VIG: 1 } },
          resources: { type: 'object', description: 'Recursos do sistema (até 8, chave em minúsculas): pv/pe/san em Ordem, vitalidade/vontade/fome/humanidade em Vampiro, sorte em Cthulhu…', additionalProperties: { type: 'object', properties: { atual: { type: 'integer' }, maximo: { type: 'integer' } } }, example: { pv: { atual: 18, maximo: 24 }, pe: { atual: 9, maximo: 12 }, san: { atual: 20, maximo: 30 } } },
          avatarUrl: { type: 'string', maxLength: 500, description: 'http(s) ou arte da app (alethea://retratos/…)', example: 'alethea://retratos/ocultista' },
          descricao: { type: 'string', maxLength: 500, example: 'Investigadora calada, de olhar atento.' },
          historia: { type: 'string', maxLength: 5000, description: 'Privada: só o dono da ficha a recebe.' },
          skills: { type: 'array', items: ref('Skill') }, rituals: { type: 'array', items: { type: 'object' } }, weapons: { type: 'array', items: { type: 'object' } },
        },
      },
    },
  },
  security: [{ bearer: [] }],
  paths: {
    '/api/characters': {
      get: { tags: ['Personagens'], summary: 'As minhas personagens (ou as de uma campanha)', parameters: [{ in: 'query', name: 'campaignId', schema: { type: 'string' } }], responses: { 200: { description: 'Lista', ...json({ type: 'array', items: ref('Character') }) } } },
      post: { tags: ['Personagens'], summary: 'Criar personagem', requestBody: json(ref('Character')), responses: { 201: { description: 'Criada', ...json(ref('Character')) }, 403: { description: 'Não é membro da campanha' } } },
    },
    '/api/characters/{id}': {
      parameters: [p('id')],
      get: { tags: ['Personagens'], summary: 'Ficha completa', responses: { 200: { description: 'Ficha', ...json(ref('Character')) }, 404: { description: 'Não existe' } } },
      patch: { tags: ['Personagens'], summary: 'Atualizar ficha', requestBody: json(ref('Character')), responses: { 200: { description: 'Atualizada' } } },
      delete: { tags: ['Personagens'], summary: 'Eliminar personagem', responses: { 204: { description: 'Eliminada' } } },
    },
    '/api/characters/{id}/resources/{key}': {
      parameters: [p('id'), { in: 'path', name: 'key', required: true, schema: { type: 'string', enum: ['pv', 'pe', 'san'] } }],
      put: { tags: ['Personagens'], summary: 'Alterar PV, PE ou Sanidade', requestBody: json({ type: 'object', properties: { atual: { type: 'integer', example: 14 } } }), responses: { 200: { description: 'Atualizado' } } },
    },
    '/api/characters/{id}/{list}': {
      parameters: [p('id'), list],
      get: { tags: ['Ficha'], summary: 'Perícias, rituais ou armas', responses: { 200: { description: 'Lista' } } },
      post: { tags: ['Ficha'], summary: 'Acrescentar perícia, ritual ou arma', requestBody: json({ type: 'object' }), responses: { 201: { description: 'Acrescentado' } } },
    },
    '/api/characters/{id}/{list}/{itemId}': {
      parameters: [p('id'), list, p('itemId')],
      delete: { tags: ['Ficha'], summary: 'Remover perícia, ritual ou arma', responses: { 204: { description: 'Removido' } } },
    },
    '/api/characters/graphql': {
      post: {
        tags: ['GraphQL'], summary: 'Consultas GraphQL à ficha',
        requestBody: json({ type: 'object', properties: { query: { type: 'string', example: '{ characters { id name avatarUrl } }' }, variables: { type: 'object' } } }),
        responses: { 200: { description: 'Resultado GraphQL' } },
      },
    },
  },
};
