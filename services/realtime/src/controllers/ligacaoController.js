import { z } from 'zod';
import { verificarToken } from '../lib/auth.js';
import { HttpError, parse } from '../lib/errors.js';

const apresentacao = z.union([z.strictObject({ tv: z.string().min(1).max(100) }), z.object({ token: z.string().min(1), campaignId: z.uuid() })]);

/**
 * Primeira mensagem do WebSocket. Uma pessoa manda o seu token e a campanha, e o Campanhas confirma que é da mesa;
 * uma TV manda só o token que recebeu ao pedir o código.
 */
export function createAutenticar(service, tvs) {
  return async (mensagem) => {
    const { tv, token, campaignId } = parse(apresentacao, mensagem);
    if (tv) return tvs.entrar(tv);
    let dados;
    try { dados = verificarToken(token); } catch { throw new HttpError(401, 'Sessão inválida ou expirada.'); }
    return { ...(await service.entrar(campaignId, { userId: dados.sub, token })), expiraEm: dados.exp && dados.exp * 1000 };
  };
}
