import fs from 'node:fs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from './errors.js';

let publicKey;
function getPublicKey() {
  if (!publicKey) publicKey = config.jwtPublicKeyFile ? fs.readFileSync(config.jwtPublicKeyFile, 'utf8') : config.jwtPublicKey;
  return publicKey;
}

/** Lança se o token não for válido. */
export function verificarToken(token) {
  return jwt.verify(token, getPublicKey(), { algorithms: ['RS256'], issuer: 'alethea-auth' });
}

/**
 * Valida o JWT localmente com a chave pública do serviço Auth (RS256).
 * Não há chamada ao Auth em cada pedido: a autenticação não cria dependência em tempo de execução.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Sessão em falta. Inicia sessão outra vez.'));
  try {
    const payload = verificarToken(token);
    req.user = { id: payload.sub, username: payload.username };
    req.token = token;
    next();
  } catch {
    next(new HttpError(401, 'Sessão inválida ou expirada.'));
  }
}
