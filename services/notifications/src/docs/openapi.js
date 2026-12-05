const json = (schema) => ({ content: { 'application/json': { schema } } });
const n = { type: 'object', properties: { id: { type: 'string' }, type: { type: 'string', example: 'sessao.agendada' }, title: { type: 'string', example: 'Nova sessão: Sessão 7' }, body: { type: 'string' }, data: { type: 'object' }, readAt: { type: 'string', format: 'date-time', nullable: true }, createdAt: { type: 'string', format: 'date-time' } } };
const id = { in: 'path', name: 'id', required: true, schema: { type: 'string' } };

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Alethea · Notificações', version: '0.1.0', description: 'Avisos gerados a partir dos eventos utilizador.registado, convite.criado, sessao.agendada e dado.lancado (RabbitMQ).' },
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas: { Notification: n } },
  security: [{ bearer: [] }],
  paths: {
    '/api/notifications': { get: { tags: ['Notificações'], summary: 'As minhas notificações', parameters: [{ in: 'query', name: 'unread', schema: { type: 'boolean' } }], responses: { 200: { description: 'Lista', ...json({ type: 'array', items: n }) } } } },
    '/api/notifications/read-all': { post: { tags: ['Notificações'], summary: 'Marcar todas como lidas', responses: { 204: { description: 'Feito' } } } },
    '/api/notifications/{id}/read': { parameters: [id], patch: { tags: ['Notificações'], summary: 'Marcar como lida', responses: { 200: { description: 'Atualizada', ...json(n) } } } },
    '/api/notifications/{id}': { parameters: [id], delete: { tags: ['Notificações'], summary: 'Apagar', responses: { 204: { description: 'Apagada' } } } },
  },
};
