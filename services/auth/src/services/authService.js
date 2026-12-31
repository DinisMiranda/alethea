import bcrypt from 'bcryptjs';
import { conflict, HttpError, notFound } from '../lib/errors.js';
import { publish } from '../lib/events.js';
import { signAccessToken } from './tokenService.js';

/**
 * Camada de serviço: regras de negócio do registo, login e perfil.
 * Recebe o modelo por injeção, para poder ser testada sem base de dados.
 */
export function createAuthService({ users, sign = signAccessToken, events = { publish } }) {
  return {
    async register({ username, email, password }) {
      const taken = await users.existsByEmailOrUsername(email, username);
      if (taken.some((u) => u.email === email)) throw conflict('Já existe uma conta com esse email.');
      if (taken.some((u) => u.username === username)) throw conflict('Esse nome de utilizador já está ocupado.');
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await users.create({ username, email, passwordHash });
      events.publish('utilizador.registado', { userId: user.id, username: user.username });
      return { user, accessToken: sign(user) };
    },

    async login({ email, password }) {
      const found = await users.findByEmailWithHash(email);
      const ok = found && (await bcrypt.compare(password, found.passwordHash));
      if (!ok) throw new HttpError(401, 'Email ou palavra-passe errados.');
      const { passwordHash: _omit, ...user } = found;
      return { user, accessToken: sign(user) };
    },

    async me(id) {
      const user = await users.findById(id);
      if (!user) throw notFound('Utilizador');
      return user;
    },

    async updateMe(id, data) {
      const user = await users.update(id, data);
      if (!user) throw notFound('Utilizador');
      return user;
    },

    async changePassword(id, { atual, nova }) {
      const hash = await users.passwordHash(id);
      if (!hash) throw notFound('Utilizador');
      // 403 e não 401: a sessão é válida, e a app termina-a quando recebe um 401.
      if (!(await bcrypt.compare(atual, hash))) throw new HttpError(403, 'A palavra-passe atual não está certa.');
      if (!(await users.changePassword(id, hash, await bcrypt.hash(nova, 10)))) throw conflict('A palavra-passe mudou entretanto. Tenta outra vez.');
    },

    async deleteMe(id) {
      const removed = await users.remove(id);
      if (!removed) throw notFound('Utilizador');
      events.publish('utilizador.eliminado', { userId: id });
    },

    async findByUsername(username) {
      const user = await users.findByUsername(username);
      if (!user) throw notFound('Utilizador');
      return { id: user.id, username: user.username, displayName: user.displayName };
    },
  };
}
