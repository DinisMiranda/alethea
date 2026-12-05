const user = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' }, username: { type: 'string' }, email: { type: 'string' },
    displayName: { type: 'string', nullable: true }, preferences: { type: 'object' }, createdAt: { type: 'string', format: 'date-time' },
  },
};
const authResponse = { type: 'object', properties: { user, accessToken: { type: 'string' } } };
const error = { type: 'object', properties: { message: { type: 'string' }, details: {} } };
const json = (schema) => ({ content: { 'application/json': { schema } } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Alethea · Auth', version: '0.1.0', description: 'Registo, login com JWT (RS256), perfil e preferências.' },
  servers: [{ url: '/' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas: { User: user, Error: error } },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Criar conta',
        requestBody: json({ type: 'object', required: ['username', 'email', 'password'], properties: { username: { type: 'string', example: 'tiago.rola' }, email: { type: 'string', example: 'tiago@exemplo.pt' }, password: { type: 'string', minLength: 8 } } }),
        responses: { 201: { description: 'Conta criada', ...json(authResponse) }, 400: { description: 'Dados inválidos', ...json(error) }, 409: { description: 'Email ou nome já usados', ...json(error) } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Iniciar sessão',
        requestBody: json({ type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } }),
        responses: { 200: { description: 'Sessão iniciada', ...json(authResponse) }, 401: { description: 'Credenciais erradas', ...json(error) } },
      },
    },
    '/api/auth/public-key': { get: { tags: ['Auth'], summary: 'Chave pública para validar tokens', responses: { 200: { description: 'PEM' } } } },
    '/api/users/me': {
      get: { tags: ['Utilizadores'], summary: 'O meu perfil', security: [{ bearer: [] }], responses: { 200: { description: 'Perfil', ...json(user) }, 401: { description: 'Sem sessão', ...json(error) } } },
      patch: {
        tags: ['Utilizadores'], summary: 'Editar perfil e preferências', security: [{ bearer: [] }],
        requestBody: json({ type: 'object', properties: { displayName: { type: 'string' }, preferences: { type: 'object' } } }),
        responses: { 200: { description: 'Perfil atualizado', ...json(user) } },
      },
      delete: { tags: ['Utilizadores'], summary: 'Eliminar conta (publica utilizador.eliminado)', security: [{ bearer: [] }], responses: { 204: { description: 'Conta eliminada' } } },
    },
    '/api/users/by-username/{username}': {
      get: { tags: ['Utilizadores'], summary: 'Procurar utilizador (usado pelo serviço Campanhas)', security: [{ bearer: [] }], parameters: [{ in: 'path', name: 'username', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Utilizador' }, 404: { description: 'Não existe', ...json(error) } } },
    },
  },
};
