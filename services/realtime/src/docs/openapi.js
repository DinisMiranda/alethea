const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const idParam = (name = 'id') => ({ in: 'path', name, required: true, schema: { type: 'string', format: 'uuid' } });
const sec = [{ bearer: [] }];
const err = (d) => ({ description: d, ...json(ref('Error')) });
const uuid = { type: 'string', format: 'uuid' };
const versao = { type: 'integer', minimum: 1, description: 'A versão que o cliente leu.', example: 4 };
const corpo = (required, properties) => json({ type: 'object', required: ['versao', ...required], properties: { versao, ...properties } });
/** Todas as escritas devolvem o combate inteiro e partilham os mesmos erros. */
const escrita = (codigo = 200, extra = {}) => ({
  [codigo]: { description: 'Combate atualizado', ...json(ref('Combate')) },
  400: err('Dados inválidos'), 403: err('Sem permissão'), 404: err('Não existe'),
  409: err('O combate mudou desde essa versão (details.versao traz a atual) ou já terminou'), ...extra,
});
const condicoes = { type: 'array', maxItems: 12, items: { type: 'string', maxLength: 40 }, example: ['Agarrado'] };

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Alethea · Tempo real', version: '0.1.0',
    description: 'Mesa de combate: iniciativa, turnos, PV e condições. Cada escrita leva a `versao` lida e devolve o combate inteiro. Os PV das personagens ficam guardados na ficha (serviço Personagens). Tempo real: WebSocket em `/api/combates/ws`; a primeira mensagem é `{token, campaignId}` e cada mudança chega como `{tipo: "combate", combate}`. Uma TV apresenta-se com `{tv: token}` e recebe também `{tipo: "dado", dado}`.',
  },
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { message: { type: 'string' }, details: {} } },
      Combatente: {
        type: 'object',
        properties: {
          id: uuid,
          characterId: { type: 'string', nullable: true, description: 'Ficha; null num inimigo.' },
          ownerId: { ...uuid, nullable: true, description: 'Dono da ficha.' },
          nome: { type: 'string', example: 'Zumbi de sangue' },
          iniciativa: { type: 'integer', nullable: true },
          pvAtual: { type: 'integer', nullable: true, description: 'Os jogadores não o recebem nos inimigos.' },
          pvMaximo: { type: 'integer', nullable: true, description: 'Os jogadores não o recebem nos inimigos.' },
          saude: { type: 'string', nullable: true, enum: ['ileso', 'ferido', 'critico', 'caido'], description: 'Estado aproximado (critico: até um quarto dos PV).' },
          condicoes,
          visivel: { type: 'boolean', description: 'false: só o mestre e o dono da ficha o recebem.' },
        },
      },
      Combate: {
        type: 'object',
        properties: {
          id: uuid, campaignId: uuid,
          estado: { type: 'string', enum: ['preparar', 'ativo', 'terminado'] },
          ronda: { type: 'integer', example: 1 },
          turno: { ...uuid, nullable: true, description: 'Combatente que está a jogar. Para os jogadores vem null se for a vez de alguém escondido.' },
          versao: { type: 'integer', example: 4 },
          papel: { type: 'string', enum: ['mestre', 'jogador'], description: 'De quem fez o pedido.' },
          combatentes: { type: 'array', description: 'Pela ordem dos turnos.', items: ref('Combatente') },
          createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
          terminadoEm: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      OpcoesTv: {
        type: 'object', description: 'O que aparece na TV.',
        properties: {
          iniciativa: { type: 'boolean', default: true }, dados: { type: 'boolean', default: true, description: 'Lançamentos da mesa.' },
          vidaInimigos: { type: 'boolean', default: false, description: 'Sem isto, a TV só recebe o estado aproximado.' },
        },
      },
      Tv: {
        type: 'object',
        properties: {
          id: uuid, campaignId: uuid, opcoes: ref('OpcoesTv'),
          mesa: { type: 'object', properties: { nome: { type: 'string' }, sistema: { type: 'string' }, membros: { type: 'array', items: { type: 'object', properties: { nome: { type: 'string' }, papel: { type: 'string' } } } } } },
          expiraEm: { type: 'string', format: 'date-time' }, ligadaEm: { type: 'string', format: 'date-time' },
        },
      },
      CombatenteInput: {
        type: 'object', description: 'Uma ficha da campanha (characterId) ou um inimigo (nome e pvMaximo), nunca os dois.',
        properties: {
          characterId: { type: 'string' }, nome: { type: 'string', maxLength: 60 }, pvMaximo: { type: 'integer', minimum: 1, maximum: 9999 },
          iniciativa: { type: 'integer' }, visivel: { type: 'boolean', default: true }, condicoes,
        },
      },
    },
  },
  security: sec,
  paths: {
    '/api/combates': {
      get: {
        tags: ['Combate'], summary: 'Combate por terminar de uma campanha (membros)',
        parameters: [{ in: 'query', name: 'campaignId', required: true, schema: uuid }],
        responses: { 200: { description: 'O combate, ou null se não houver', ...json({ type: 'object', properties: { combate: { nullable: true, allOf: [ref('Combate')] } } }) }, 403: err('Não é membro') },
      },
      post: {
        tags: ['Combate'], summary: 'Abrir um combate (só mestre)',
        requestBody: json({ type: 'object', required: ['campaignId'], properties: { campaignId: uuid } }),
        responses: { 201: { description: 'Aberto', ...json(ref('Combate')) }, 403: err('Não é mestre'), 409: err('A campanha já tem um combate aberto') },
      },
    },
    '/api/combates/tvs': {
      post: {
        tags: ['TV'], summary: 'A TV pede um código (sem sessão; vale 10 minutos)', security: [],
        responses: {
          201: { description: 'O código a mostrar e o token só de leitura da TV', ...json({ type: 'object', properties: { codigo: { type: 'string', example: '4729' }, token: { type: 'string' }, expiraEm: { type: 'string', format: 'date-time' } } }) },
          503: err('Demasiadas TVs à espera'),
        },
      },
      get: {
        tags: ['TV'], summary: 'TVs ligadas a uma campanha (só mestre)', parameters: [{ in: 'query', name: 'campaignId', required: true, schema: uuid }],
        responses: { 200: { description: 'TVs', ...json({ type: 'array', items: ref('Tv') }) }, 403: err('Não é mestre') },
      },
    },
    '/api/combates/tvs/estado': {
      get: {
        tags: ['TV'], summary: 'A TV pergunta se já foi aprovada', description: 'No Authorization vai o token da TV, não um JWT.',
        responses: { 200: { description: 'ligada, mesa, opcoes e expiraEm' }, 401: err('Expirou ou foi desligada: pedir um código novo') },
      },
    },
    '/api/combates/tvs/ligar': {
      post: {
        tags: ['TV'], summary: 'Aprovar a TV que mostra este código (só mestre; fica ligada 12 horas)',
        requestBody: json({ type: 'object', required: ['codigo', 'campaignId'], properties: { codigo: { type: 'string', pattern: '^\\d{4}$' }, campaignId: uuid, opcoes: ref('OpcoesTv') } }),
        responses: { 200: { description: 'Ligada', ...json(ref('Tv')) }, 403: err('Não é mestre'), 404: err('Nenhuma TV mostra esse código') },
      },
    },
    '/api/combates/tvs/{id}': {
      parameters: [idParam()],
      patch: {
        tags: ['TV'], summary: 'Mudar o que a TV mostra (só mestre)', requestBody: json({ type: 'object', required: ['opcoes'], properties: { opcoes: ref('OpcoesTv') } }),
        responses: { 200: { description: 'Mudada', ...json(ref('Tv')) }, 403: err('Não é mestre'), 404: err('Não existe') },
      },
      delete: { tags: ['TV'], summary: 'Desligar a TV (só mestre)', responses: { 204: { description: 'Desligada' }, 403: err('Não é mestre'), 404: err('Não existe') } },
    },
    '/api/combates/{id}/combatentes': {
      parameters: [idParam()],
      post: {
        tags: ['Combatentes'], summary: 'Juntar fichas e inimigos (só mestre; até 20 de cada vez, 40 no total)',
        requestBody: corpo(['combatentes'], { combatentes: { type: 'array', minItems: 1, maxItems: 20, items: ref('CombatenteInput') } }),
        responses: escrita(201, { 503: err('Personagens indisponível') }),
      },
    },
    '/api/combates/{id}/combatentes/{cid}': {
      parameters: [idParam(), idParam('cid')],
      patch: {
        tags: ['Combatentes'], summary: 'Mudar PV, condições e visibilidade (o jogador só os PV da sua ficha)',
        requestBody: corpo([], { pvAtual: { type: 'integer', minimum: 0, description: 'Limitado ao máximo do combatente.' }, condicoes, visivel: { type: 'boolean' } }),
        responses: escrita(200, { 503: err('Personagens indisponível: nada mudou') }),
      },
      delete: {
        tags: ['Combatentes'], summary: 'Tirar do combate (só mestre)',
        parameters: [{ in: 'query', name: 'versao', required: true, schema: versao }], responses: escrita(),
      },
    },
    '/api/combates/{id}/iniciativa': {
      parameters: [idParam()],
      post: {
        tags: ['Turnos'], summary: 'Lançar a iniciativa para todos ou escrever valores (só mestre)',
        description: 'Com `valores`, só muda quem lá vem (null apaga). Sem `valores`, lança 1d{dado} + bónus para todos.',
        requestBody: corpo([], {
          valores: { type: 'object', additionalProperties: { type: 'integer', nullable: true }, description: 'Por id do combatente.' },
          dado: { type: 'integer', minimum: 2, maximum: 100, default: 20 },
          bonus: { type: 'object', additionalProperties: { type: 'integer' }, description: 'Por id do combatente.' },
        }),
        responses: escrita(),
      },
    },
    '/api/combates/{id}/turno': {
      parameters: [idParam()],
      post: {
        tags: ['Turnos'], summary: 'Passar ou recuar o turno (só mestre); o primeiro avanço começa o combate',
        requestBody: corpo([], { direcao: { type: 'string', enum: ['avancar', 'recuar'], default: 'avancar' } }), responses: escrita(),
      },
    },
    '/api/combates/{id}/terminar': {
      parameters: [idParam()],
      post: { tags: ['Combate'], summary: 'Terminar (só mestre)', requestBody: corpo([], {}), responses: escrita() },
    },
  },
};
