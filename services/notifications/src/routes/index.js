import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';

export function createRoutes(c) {
  const r = Router();
  r.use(requireAuth);
  r.get('/', c.list);
  r.post('/read-all', c.markAllRead);
  r.patch('/:id/read', c.markRead);
  r.delete('/:id', c.remove);
  return r;
}
