import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';

export function createRoutes(c, tv) {
  const r = Router();
  // A TV não tem sessão: pede um código e identifica-se com o token que recebeu.
  r.post('/tvs', tv.pedirCodigo);
  r.get('/tvs/estado', tv.estado);
  r.use(requireAuth);
  r.post('/', c.criar);
  r.get('/', c.aberto);
  r.get('/tvs', tv.listar);
  r.post('/tvs/ligar', tv.ligar);
  r.patch('/tvs/:id', tv.mudar);
  r.delete('/tvs/:id', tv.desligar);
  r.post('/:id/combatentes', c.juntar);
  r.patch('/:id/combatentes/:cid', c.mudarCombatente);
  r.delete('/:id/combatentes/:cid', c.tirar);
  r.post('/:id/iniciativa', c.iniciativa);
  r.post('/:id/turno', c.turno);
  r.post('/:id/terminar', c.terminar);
  return r;
}
