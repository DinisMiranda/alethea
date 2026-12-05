import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';

export function createRoutes(c) {
  const r = Router();
  r.use(requireAuth);
  r.get('/', c.list);
  r.post('/', c.create);
  r.get('/:id', c.get);
  r.patch('/:id', c.update);
  r.delete('/:id', c.remove);
  r.put('/:id/resources/:key', c.setResource);
  r.get('/:id/:list', c.listItems);
  r.post('/:id/:list', c.addItem);
  r.delete('/:id/:list/:itemId', c.removeItem);
  return r;
}
