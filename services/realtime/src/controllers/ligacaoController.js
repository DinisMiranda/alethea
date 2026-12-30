import { z } from 'zod';
import { verificarToken } from '../lib/auth.js';
import { HttpError, parse } from '../lib/errors.js';

const apresentacao = z.object({ token: z.string().min(1), campaignId: z.uuid() });

/** Primeira mensagem do WebSocket: valida o token e confirma, no Campanhas, que a pessoa é da mesa. */
export function createAutenticar(service) {
  return async (mensagem) => {
    const { token, campaignId } = parse(apresentacao, mensagem);
    let dados;
    try { dados = verificarToken(token); } catch { throw new HttpError(401, 'Sessão inválida ou expirada.'); }
    return { ...(await service.entrar(campaignId, { userId: dados.sub, token })), expiraEm: dados.exp && dados.exp * 1000 };
  };
}
