import fs from 'node:fs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

let privateKey;
function getPrivateKey() {
  if (!privateKey) privateKey = config.jwtPrivateKeyFile ? fs.readFileSync(config.jwtPrivateKeyFile, 'utf8') : config.jwtPrivateKey;
  if (!privateKey) throw new Error('JWT_PRIVATE_KEY(_FILE) não definido');
  return privateKey;
}

export function getPublicKeyPem() {
  return config.jwtPublicKeyFile ? fs.readFileSync(config.jwtPublicKeyFile, 'utf8') : config.jwtPublicKey;
}

/** Assina o token com a chave privada. Os outros serviços validam-no com a chave pública. */
export function signAccessToken(user) {
  return jwt.sign({ username: user.username }, getPrivateKey(), {
    algorithm: 'RS256',
    subject: user.id,
    issuer: 'alethea-auth',
    expiresIn: config.jwtExpiresIn,
  });
}
