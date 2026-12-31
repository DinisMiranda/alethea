import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { getPublicKeyPem } from '../services/tokenService.js';

/** Camada de rotas: URI + método HTTP → controlador. */
export function createRoutes(controller) {
  const auth = Router();
  auth.post('/register', controller.register);
  auth.post('/login', controller.login);
  auth.post('/password/forgot', controller.forgotPassword);
  auth.post('/password/reset', controller.resetPassword);
  auth.get('/public-key', (req, res) => res.type('text/plain').send(getPublicKeyPem()));

  const users = Router();
  users.use(requireAuth);
  users.get('/me', controller.me);
  users.patch('/me', controller.updateMe);
  users.post('/me/password', controller.changePassword);
  users.delete('/me', controller.deleteMe);
  users.get('/by-username/:username', controller.byUsername);

  return { auth, users };
}
