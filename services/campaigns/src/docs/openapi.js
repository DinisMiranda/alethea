const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const idParam = (name = 'id') => ({ in: 'path', name, required: true, schema: { type: 'string', format: 'uuid' } });
const sec = [{ bearer: [] }];
const err = (d) => ({ description: d, ...json(ref('Error')) });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Alethea · Campanhas & Sessões', version: '0.1.0', description: 'Campanhas, membros, convites, sessões, presenças e notas.' },
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { message: { type: 'string' }, details: {} } },
      Campaign: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string', example: 'A última profecia' }, system: { type: 'string', example: 'Ordem Paranormal' }, description: { type: 'string' }, ownerId: { type: 'string' }, joinCode: { type: 'string', example: 'K7Q2MX' }, status: { type: 'string', enum: ['ativa', 'pausada', 'terminada'] }, role: { type: 'string', enum: ['mestre', 'jogador'] }, houseRules: { type: 'array', items: { type: 'object', properties: { texto: { type: 'string', example: 'Crítico com dano máximo' }, ativa: { type: 'boolean' } } } }, sessionCount: { type: 'integer' }, sessaoZero: { type: 'object', description: 'Sessão zero: o que a mesa já combinou. Só o mestre a muda (PATCH).', properties: { feitos: { type: 'array', maxItems: 30, items: { type: 'string', maxLength: 40 }, example: ['tom', 'limites', 'personagens'] }, tom: { type: 'string', maxLength: 500 }, limites: { type: 'string', maxLength: 1000 }, frequencia: { type: 'string', maxLength: 120, example: 'Sextas, 21h' }, notas: { type: 'string', maxLength: 2000 } } } } },
      CampaignInput: { type: 'object', required: ['name', 'system'], properties: { name: { type: 'string' }, system: { type: 'string' }, description: { type: 'string' }, coverUrl: { type: 'string', maxLength: 500, description: 'http(s) ou arte da app (alethea://capas/…)', example: 'alethea://capas/floresta-sombria' }, houseRules: { type: 'array', items: { type: 'object', properties: { texto: { type: 'string', example: 'Crítico com dano máximo' }, ativa: { type: 'boolean' } } } } } },
      Session: { type: 'object', properties: { id: { type: 'string' }, campaignId: { type: 'string' }, title: { type: 'string', example: 'Sessão 7' }, scheduledAt: { type: 'string', format: 'date-time' }, attendance: { type: 'array', items: { type: 'object' } } } },
      SessionInput: { type: 'object', required: ['title', 'scheduledAt'], properties: { title: { type: 'string' }, scheduledAt: { type: 'string', format: 'date-time' } } },
      Note: {
        type: 'object',
        properties: {
          id: { type: 'string' }, campaignId: { type: 'string', nullable: true }, title: { type: 'string' }, body: { type: 'string' },
          sessionId: { type: 'string', format: 'uuid', nullable: true },
          sessionTitle: { type: 'string', nullable: true, example: 'Sessão 1 · O chamado' },
          sessionNumber: { type: 'integer', nullable: true, example: 1, description: 'Ordem da sessão na campanha (por data).' },
        },
      },
      NoteInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string' }, body: { type: 'string' }, campaignId: { type: 'string', description: 'Só na criação.' },
          sessionId: { type: 'string', format: 'uuid', nullable: true, description: 'Sessão da mesma campanha; null desliga (só no PATCH).' },
        },
      },
    },
  },
  security: sec,
  paths: {
    '/api/campaigns': {
      get: { tags: ['Campanhas'], summary: 'As minhas campanhas', parameters: [{ in: 'query', name: 'role', schema: { type: 'string', enum: ['mestre', 'jogador'] } }], responses: { 200: { description: 'Lista', ...json({ type: 'array', items: ref('Campaign') }) } } },
      post: { tags: ['Campanhas'], summary: 'Criar campanha (fico mestre)', requestBody: json(ref('CampaignInput')), responses: { 201: { description: 'Criada', ...json(ref('Campaign')) }, 400: err('Dados inválidos') } },
    },
    '/api/campaigns/join': { post: { tags: ['Campanhas'], summary: 'Entrar com código', requestBody: json({ type: 'object', properties: { code: { type: 'string', example: 'K7Q2MX' } } }), responses: { 201: { description: 'Entrou', ...json(ref('Campaign')) }, 404: err('Código errado'), 409: err('Já é membro') } } },
    '/api/campaigns/{id}': {
      parameters: [idParam()],
      get: { tags: ['Campanhas'], summary: 'Ver campanha', responses: { 200: { description: 'Campanha', ...json(ref('Campaign')) }, 403: err('Não é membro'), 404: err('Não existe') } },
      patch: { tags: ['Campanhas'], summary: 'Editar (só mestre), incluindo status e sessaoZero', requestBody: json({ allOf: [ref('CampaignInput'), { type: 'object', properties: { status: { type: 'string', enum: ['ativa', 'pausada', 'terminada'] }, sessaoZero: { $ref: '#/components/schemas/Campaign/properties/sessaoZero' } } }] }), responses: { 200: { description: 'Atualizada' }, 403: err('Não é mestre') } },
      delete: { tags: ['Campanhas'], summary: 'Eliminar (só mestre)', responses: { 204: { description: 'Eliminada' } } },
    },
    '/api/campaigns/{id}/members': { parameters: [idParam()], get: { tags: ['Membros'], summary: 'Membros', responses: { 200: { description: 'Lista' } } } },
    '/api/campaigns/{id}/members/{userId}': {
      parameters: [idParam(), idParam('userId')],
      get: { tags: ['Membros'], summary: 'Confirmar se é membro (usado por Personagens)', responses: { 200: { description: 'É membro' }, 404: err('Não é membro') } },
      delete: { tags: ['Membros'], summary: 'Remover jogador ou sair', responses: { 204: { description: 'Removido' } } },
    },
    '/api/campaigns/{id}/invites': { parameters: [idParam()], post: { tags: ['Membros'], summary: 'Convidar por nome de utilizador (publica convite.criado)', requestBody: json({ type: 'object', properties: { username: { type: 'string' } } }), responses: { 201: { description: 'Convite criado' }, 404: err('Utilizador não existe'), 503: err('Auth indisponível') } } },
    '/api/campaigns/{id}/sessions': {
      parameters: [idParam()],
      get: { tags: ['Sessões'], summary: 'Sessões da campanha', responses: { 200: { description: 'Lista', ...json({ type: 'array', items: ref('Session') }) } } },
      post: { tags: ['Sessões'], summary: 'Agendar sessão (publica sessao.agendada)', requestBody: json(ref('SessionInput')), responses: { 201: { description: 'Agendada', ...json(ref('Session')) } } },
    },
    '/api/sessions/{sessionId}': {
      parameters: [idParam('sessionId')],
      patch: { tags: ['Sessões'], summary: 'Editar sessão', requestBody: json(ref('SessionInput')), responses: { 200: { description: 'Atualizada' } } },
      delete: { tags: ['Sessões'], summary: 'Cancelar sessão', responses: { 204: { description: 'Cancelada' } } },
    },
    '/api/sessions/{sessionId}/attendance': { parameters: [idParam('sessionId')], put: { tags: ['Sessões'], summary: 'Confirmar ou recusar presença', requestBody: json({ type: 'object', properties: { status: { type: 'string', enum: ['presente', 'ausente'] } } }), responses: { 200: { description: 'Registado' } } } },
    '/api/notes': {
      get: { tags: ['Notas'], summary: 'As minhas notas', parameters: [{ in: 'query', name: 'campaignId', schema: { type: 'string' } }], responses: { 200: { description: 'Lista', ...json({ type: 'array', items: ref('Note') }) } } },
      post: { tags: ['Notas'], summary: 'Criar nota', requestBody: json(ref('NoteInput')), responses: { 201: { description: 'Criada', ...json(ref('Note')) } } },
    },
    '/api/notes/{noteId}': {
      parameters: [idParam('noteId')],
      get: { tags: ['Notas'], summary: 'Ver nota', responses: { 200: { description: 'Nota' } } },
      patch: { tags: ['Notas'], summary: 'Editar nota', requestBody: json(ref('NoteInput')), responses: { 200: { description: 'Atualizada' } } },
      delete: { tags: ['Notas'], summary: 'Apagar nota', responses: { 204: { description: 'Apagada' } } },
    },
  },
};
