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
    '/api/auth/password/forgot': {
      post: {
        tags: ['Auth'], summary: 'Pedir um código para recuperar a palavra-passe',
        description: 'Envia por email um código válido durante 15 minutos. Responde 202 quer a conta exista ou não. No máximo um email por minuto e por conta.',
        requestBody: json({ type: 'object', required: ['email'], properties: { email: { type: 'string', example: 'tiago@exemplo.pt' } } }),
        responses: { 202: { description: 'Pedido aceite', ...json({ type: 'object', properties: { message: { type: 'string' } } }) }, 400: { description: 'Email inválido', ...json(error) } },
      },
    },
    '/api/auth/password/reset': {
      post: {
        tags: ['Auth'], summary: 'Definir uma nova palavra-passe com o código',
        description: 'O código só serve uma vez e aceita 5 tentativas.',
        requestBody: json({ type: 'object', required: ['email', 'code', 'password'], properties: { email: { type: 'string', example: 'tiago@exemplo.pt' }, code: { type: 'string', example: 'K7MP2XQA' }, password: { type: 'string', minLength: 8, maxLength: 128 } } }),
        responses: { 204: { description: 'Palavra-passe alterada' }, 400: { description: 'Dados inválidos, ou código errado ou expirado', ...json(error) } },
      },
    },
    '/api/auth/public-key': { get: { tags: ['Auth'], summary: 'Chave pública para validar tokens', responses: { 200: { description: 'PEM' } } } },
    '/api/users/me': {
      get: { tags: ['Utilizadores'], summary: 'O meu perfil', security: [{ bearer: [] }], responses: { 200: { description: 'Perfil', ...json(user) }, 401: { description: 'Sem sessão', ...json(error) } } },
      patch: {
        tags: ['Utilizadores'], summary: 'Editar perfil e preferências', security: [{ bearer: [] }],
        requestBody: json({
          type: 'object',
          properties: {
            displayName: { type: 'string' },
            preferences: {
              type: 'object',
              description: 'Junção rasa: um subobjeto (notificacoes, acessibilidade) substitui o anterior por inteiro.',
              properties: {
                idioma: { type: 'string', enum: ['pt-PT', 'en'] },
                tema: { type: 'string', enum: ['claro', 'escuro', 'automatico'] },
                sistemas: { type: 'array', maxItems: 30, items: { type: 'string', maxLength: 40 } },
                tamanhoTexto: { type: 'number', minimum: 1, maximum: 1.3 },
                bio: { type: 'string', maxLength: 280 },
                papelMesa: { type: 'string', enum: ['jogador', 'mestre', 'ambos'] },
                avatar: { type: 'string', maxLength: 500, description: 'http(s) ou arte da app (alethea://retratos/…)', example: 'alethea://retratos/ocultista' },
                notificacoes: { type: 'object', properties: { sessoes: { type: 'boolean' }, lembreteAtivo: { type: 'boolean' }, lembrete: { type: 'string', enum: ['1h', '1d'] }, convites: { type: 'boolean' } } },
                acessibilidade: { type: 'object', properties: { reduzirAnimacoes: { type: 'boolean' }, negrito: { type: 'boolean' }, vibrarDados: { type: 'boolean' }, altoContraste: { type: 'boolean' } } },
              },
            },
          },
        }),
        responses: { 200: { description: 'Perfil atualizado', ...json(user) } },
      },
      delete: { tags: ['Utilizadores'], summary: 'Eliminar conta (publica utilizador.eliminado)', security: [{ bearer: [] }], responses: { 204: { description: 'Conta eliminada' } } },
    },
    '/api/users/me/password': {
      post: {
        tags: ['Utilizadores'], summary: 'Mudar a palavra-passe (pede a atual)', security: [{ bearer: [] }],
        requestBody: json({ type: 'object', required: ['atual', 'nova'], properties: { atual: { type: 'string', format: 'password' }, nova: { type: 'string', format: 'password', minLength: 8, maxLength: 128 } } }),
        responses: { 204: { description: 'Mudada' }, 400: { description: 'Dados inválidos', ...json(error) }, 403: { description: 'A atual está errada', ...json(error) } },
      },
    },
    '/api/users/by-username/{username}': {
      get: { tags: ['Utilizadores'], summary: 'Procurar utilizador (usado pelo serviço Campanhas)', security: [{ bearer: [] }], parameters: [{ in: 'path', name: 'username', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Utilizador' }, 404: { description: 'Não existe', ...json(error) } } },
    },
  },
};
