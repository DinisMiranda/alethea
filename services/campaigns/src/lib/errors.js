export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (what = 'Recurso') => new HttpError(404, `${what} não encontrado.`);
export const forbidden = (msg = 'Não tens permissão para isto.') => new HttpError(403, msg);
export const conflict = (msg) => new HttpError(409, msg);

/** Valida o corpo/params com um schema zod e devolve 400 com os campos em erro. */
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(400, 'Dados inválidos.', result.error.issues.map((i) => ({ campo: i.path.join('.'), erro: i.message })));
  }
  return result.data;
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status ?? 500;
  if (status >= 500) req.log?.error({ err }, 'erro inesperado');
  res.status(status).json({ message: status >= 500 ? 'Erro interno do servidor.' : err.message, details: err.details });
}
