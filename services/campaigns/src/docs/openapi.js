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
      Personalizacao: {
        type: 'object', required: ['v'],
        description: 'Camada por cima do catálogo do sistema (formato v1). Cada lista: ausente = herdada; {modo:"ajustar", itens?, esconder?} = itens novos ou alterados (pela chave) e escondidos; {modo:"substituir", itens} = lista inteira (itens obrigatório). A resolução dos testes, o dado base, o nome e a licença não se personalizam (caem). Tudo o que está aqui (incluindo guia.mestre e notas) é visível a todos os membros. Textos sem caracteres de controlo nem invisíveis. Uma personalização sem nada equivale a repor. Máximo 64 KB.',
        properties: {
          v: { type: 'integer', enum: [1] }, titulo: { type: 'string', maxLength: 60, example: 'Mesa da Rita' }, notas: { type: 'string', maxLength: 2000 },
          geracao: { type: 'string', maxLength: 600 }, niveis: { type: 'string', maxLength: 600 },
          atributos: { $ref: '#/components/schemas/AjusteLista' }, pericias: { $ref: '#/components/schemas/AjusteLista' }, escolhas: { $ref: '#/components/schemas/AjusteLista' },
          opcoes: { type: 'object', description: 'Opções de cada escolha (origem, classe…), pela id da escolha.', additionalProperties: { $ref: '#/components/schemas/AjusteLista' } },
          recursos: { $ref: '#/components/schemas/AjusteLista' }, referencias: { $ref: '#/components/schemas/AjusteLista' },
          guia: { type: 'object', properties: { resumo: { type: 'string', maxLength: 600 }, comoJogar: { type: 'array', items: { type: 'string' } }, mestre: { type: 'array', items: { type: 'string' } }, jogadores: { type: 'array', items: { type: 'string' } }, sessaoZero: { type: 'array', items: { type: 'string' } } } },
        },
      },
      AjusteLista: { type: 'object', required: ['modo'], properties: { modo: { type: 'string', enum: ['ajustar', 'substituir'] }, itens: { type: 'array', items: { type: 'object' } }, esconder: { type: 'array', items: { type: 'string' }, description: 'Chaves dos itens do catálogo a esconder (só em ajustar).' } } },
      PersonalizacaoResposta: { type: 'object', properties: { personalizacao: { nullable: true, allOf: [{ $ref: '#/components/schemas/Personalizacao' }] }, atualizadaEm: { type: 'string', format: 'date-time', nullable: true } } },
      Campaign: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string', example: 'A última profecia' }, system: { type: 'string', example: 'Ordem Paranormal' }, description: { type: 'string' }, ownerId: { type: 'string' }, joinCode: { type: 'string', example: 'K7Q2MX' }, status: { type: 'string', enum: ['ativa', 'pausada', 'terminada'] }, role: { type: 'string', enum: ['mestre', 'jogador'] }, houseRules: { type: 'array', items: { type: 'object', properties: { texto: { type: 'string', example: 'Crítico com dano máximo' }, ativa: { type: 'boolean' } } } }, sessionCount: { type: 'integer' }, personalizada: { type: 'boolean', description: 'O mestre personalizou o conteúdo do sistema (ver /personalizacao).' }, personalizadaEm: { type: 'string', format: 'date-time', nullable: true }, sessaoZero: { type: 'object', description: 'Sessão zero: o que a mesa já combinou. Só o mestre a muda (PATCH).', properties: { feitos: { type: 'array', maxItems: 30, items: { type: 'string', maxLength: 40 }, example: ['tom', 'limites', 'personagens'] }, tom: { type: 'string', maxLength: 500 }, limites: { type: 'string', maxLength: 1000 }, frequencia: { type: 'string', maxLength: 120, example: 'Sextas, 21h' }, notas: { type: 'string', maxLength: 2000 } } } } },
      CampaignInput: { type: 'object', required: ['name', 'system'], properties: { name: { type: 'string' }, system: { type: 'string' }, description: { type: 'string' }, coverUrl: { type: 'string', maxLength: 500, description: 'http(s) ou arte da app (alethea://capas/…)', example: 'alethea://capas/floresta-sombria' }, houseRules: { type: 'array', items: { type: 'object', properties: { texto: { type: 'string', example: 'Crítico com dano máximo' }, ativa: { type: 'boolean' } } } } } },
      Session: { type: 'object', properties: { id: { type: 'string' }, campaignId: { type: 'string' }, title: { type: 'string', example: 'Sessão 7' }, resumo: { type: 'string', description: 'O que aconteceu na sessão (vazio se ainda não foi escrito).' }, scheduledAt: { type: 'string', format: 'date-time' }, attendance: { type: 'array', items: { type: 'object' } } } },
      SessionInput: { type: 'object', required: ['title', 'scheduledAt'], properties: { title: { type: 'string' }, scheduledAt: { type: 'string', format: 'date-time' } } },
      SessionPatch: { type: 'object', properties: { title: { type: 'string' }, scheduledAt: { type: 'string', format: 'date-time' }, resumo: { type: 'string', maxLength: 5000, description: "Recap da sessão, lido por toda a mesa; '' apaga-o." } } },
      Registo: { type: 'object', properties: { id: { type: 'string', format: 'uuid' }, campaignId: { type: 'string', format: 'uuid' }, tipo: { type: 'string', enum: ['npc', 'local'] }, nome: { type: 'string', example: 'Padre Anselmo' }, descricao: { type: 'string' }, visivel: { type: 'boolean', description: 'false: só o mestre o recebe.' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      RegistoInput: { type: 'object', required: ['tipo', 'nome'], properties: { tipo: { type: 'string', enum: ['npc', 'local'], description: 'Só na criação.' }, nome: { type: 'string', maxLength: 80 }, descricao: { type: 'string', maxLength: 2000 }, visivel: { type: 'boolean', default: true } } },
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
      patch: { tags: ['Campanhas'], summary: 'Editar (só mestre), incluindo status e sessaoZero', requestBody: json({ allOf: [ref('CampaignInput'), { type: 'object', properties: { status: { type: 'string', enum: ['ativa', 'pausada', 'terminada'] }, sessaoZero: { $ref: '#/components/schemas/Campaign/properties/sessaoZero' } } }] }), responses: { 200: { description: 'Atualizada' }, 403: err('Não é mestre'), 409: err('Mudar de sistema com a personalização ativa: repõe-a primeiro') } },
      delete: { tags: ['Campanhas'], summary: 'Eliminar (só mestre)', responses: { 204: { description: 'Eliminada' } } },
    },
    '/api/campaigns/{id}/personalizacao': {
      parameters: [idParam()],
      get: { tags: ['Campanhas'], summary: 'Personalização do sistema (qualquer membro)', responses: { 200: { description: 'Personalização (null se a campanha usa o catálogo original)', ...json(ref('PersonalizacaoResposta')) }, 403: err('Não é membro'), 404: err('Não existe') } },
      put: { tags: ['Campanhas'], summary: 'Guardar a personalização (só mestre; substitui o documento)', requestBody: json(ref('Personalizacao')), responses: { 200: { description: 'Guardada', ...json(ref('PersonalizacaoResposta')) }, 400: err('Formato ou limites inválidos'), 403: err('Não é mestre'), 404: err('Não existe') } },
      delete: { tags: ['Campanhas'], summary: 'Repor o catálogo original (só mestre)', responses: { 204: { description: 'Reposta' }, 403: err('Não é mestre'), 404: err('Não existe') } },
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
      patch: { tags: ['Sessões'], summary: 'Editar sessão ou escrever o resumo (só mestre)', requestBody: json(ref('SessionPatch')), responses: { 200: { description: 'Atualizada', ...json(ref('Session')) }, 403: err('Não é mestre') } },
      delete: { tags: ['Sessões'], summary: 'Cancelar sessão', responses: { 204: { description: 'Cancelada' } } },
    },
    '/api/sessions/{sessionId}/attendance': { parameters: [idParam('sessionId')], put: { tags: ['Sessões'], summary: 'Confirmar ou recusar presença', requestBody: json({ type: 'object', properties: { status: { type: 'string', enum: ['presente', 'ausente'] } } }), responses: { 200: { description: 'Registado' } } } },
    '/api/campaigns/{id}/diario': {
      parameters: [idParam()],
      get: { tags: ['Diário'], summary: 'NPCs e locais (os jogadores só recebem os visíveis)', responses: { 200: { description: 'Lista', ...json({ type: 'array', items: ref('Registo') }) }, 403: err('Não é membro') } },
      post: { tags: ['Diário'], summary: 'Acrescentar um NPC ou local (só mestre)', requestBody: json(ref('RegistoInput')), responses: { 201: { description: 'Criado', ...json(ref('Registo')) }, 400: err('Dados inválidos'), 403: err('Não é mestre') } },
    },
    '/api/campaigns/{id}/diario/{registoId}': {
      parameters: [idParam(), idParam('registoId')],
      patch: { tags: ['Diário'], summary: 'Editar ou revelar (só mestre)', requestBody: json(ref('RegistoInput')), responses: { 200: { description: 'Atualizado', ...json(ref('Registo')) }, 403: err('Não é mestre'), 404: err('Não existe') } },
      delete: { tags: ['Diário'], summary: 'Apagar (só mestre)', responses: { 204: { description: 'Apagado' }, 403: err('Não é mestre'), 404: err('Não existe') } },
    },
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
