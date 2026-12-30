import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';

export function createRoutes(c) {
  const campaigns = Router();
  campaigns.use(requireAuth);
  campaigns.get('/', c.list);
  campaigns.post('/', c.create);
  campaigns.post('/join', c.join);
  campaigns.get('/:id', c.get);
  campaigns.patch('/:id', c.update);
  campaigns.delete('/:id', c.remove);
  campaigns.get('/:id/personalizacao', c.getPersonalizacao);
  campaigns.put('/:id/personalizacao', c.setPersonalizacao);
  campaigns.delete('/:id/personalizacao', c.reporPersonalizacao);
  campaigns.get('/:id/members', c.members);
  campaigns.get('/:id/members/:userId', c.membership);
  campaigns.delete('/:id/members/:userId', c.removeMember);
  campaigns.post('/:id/invites', c.invite);
  campaigns.get('/:id/sessions', c.listSessions);
  campaigns.post('/:id/sessions', c.createSession);
  campaigns.get('/:id/diario', c.listDiario);
  campaigns.post('/:id/diario', c.createRegisto);
  campaigns.patch('/:id/diario/:registoId', c.updateRegisto);
  campaigns.delete('/:id/diario/:registoId', c.removeRegisto);

  const sessions = Router();
  sessions.use(requireAuth);
  sessions.patch('/:sessionId', c.updateSession);
  sessions.delete('/:sessionId', c.removeSession);
  sessions.put('/:sessionId/attendance', c.setAttendance);

  const notes = Router();
  notes.use(requireAuth);
  notes.get('/', c.listNotes);
  notes.post('/', c.createNote);
  notes.get('/:noteId', c.getNote);
  notes.patch('/:noteId', c.updateNote);
  notes.delete('/:noteId', c.removeNote);

  return { campaigns, sessions, notes };
}
