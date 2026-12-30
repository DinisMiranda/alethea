import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';

export function createRoutes(c) {
  const r = Router();
  r.use(requireAuth);
  r.post('/', c.criar);
  r.get('/', c.aberto);
  r.post('/:id/combatentes', c.juntar);
  r.patch('/:id/combatentes/:cid', c.mudarCombatente);
  r.delete('/:id/combatentes/:cid', c.tirar);
  r.post('/:id/iniciativa', c.iniciativa);
  r.post('/:id/turno', c.turno);
  r.post('/:id/terminar', c.terminar);
  return r;
}
