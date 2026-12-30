import { z } from 'zod';
import { parse } from '../lib/errors.js';
import { personalizacaoBody } from './personalizacao.js';

const id = z.uuid('Identificador inválido.');
/** Imagens: só http(s) e a arte que vem com a app (alethea://retratos/…); nunca javascript: nem data:. */
const imagemUrl = z.url({ protocol: /^(https?|alethea)$/ }).max(500)
  .regex(/^(https?:\/\/|alethea:\/\/(retratos|capas|ilustracoes)\/[a-z0-9-]+$)/i, 'Imagem inválida.');
export const campaignBody = z.object({
  name: z.string().trim().min(2).max(80),
  system: z.string().trim().min(2).max(40),
  description: z.string().max(2000).optional(),
  coverUrl: imagemUrl.optional(),
  houseRules: z.array(z.object({ texto: z.string().trim().min(1).max(120), ativa: z.boolean().default(true) })).max(20).optional(),
});
/** Sessão zero: o que o mestre já combinou com a mesa (checklist) e o que ficou decidido. Campos desconhecidos caem. */
const sessaoZero = z.object({
  feitos: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  tom: z.string().max(500).optional(),
  limites: z.string().max(1000).optional(),
  frequencia: z.string().max(120).optional(),
  notas: z.string().max(2000).optional(),
});
// No PATCH, coverUrl: null tira a capa.
export const campaignPatch = campaignBody.partial().extend({ coverUrl: imagemUrl.nullable().optional(), status: z.enum(['ativa', 'pausada', 'terminada']).optional(), sessaoZero: sessaoZero.optional() });
const sessionBody = z.object({ title: z.string().trim().min(2).max(80), scheduledAt: z.iso.datetime({ offset: true }) });
/** No PATCH, resumo é o recap da sessão, que toda a mesa lê ('' apaga-o). */
export const sessionPatch = sessionBody.partial().extend({ resumo: z.string().trim().max(5000).optional() });
export const registoBody = z.object({
  tipo: z.enum(['npc', 'local']),
  nome: z.string().trim().min(1).max(80),
  descricao: z.string().trim().max(2000).optional(),
  visivel: z.boolean().optional(),
});
export const registoPatch = registoBody.omit({ tipo: true }).partial();
const noteBody = z.object({ title: z.string().trim().min(1).max(120), body: z.string().max(20000).optional(), campaignId: id.optional(), sessionId: id.nullable().optional() });

export function createCampaignController(s) {
  const uid = (req) => req.user.id;
  return {
    list: async (req, res) => res.json(await s.list(uid(req), parse(z.enum(['mestre', 'jogador']).optional(), req.query.role))),
    get: async (req, res) => res.json(await s.get(parse(id, req.params.id), uid(req))),
    create: async (req, res) => res.status(201).json(await s.create(uid(req), parse(campaignBody, req.body), req.user.username)),
    update: async (req, res) => res.json(await s.update(parse(id, req.params.id), uid(req), parse(campaignPatch, req.body))),
    remove: async (req, res) => { await s.remove(parse(id, req.params.id), uid(req)); res.status(204).end(); },

    getPersonalizacao: async (req, res) => res.json(await s.getPersonalizacao(parse(id, req.params.id), uid(req))),
    setPersonalizacao: async (req, res) => res.json(await s.setPersonalizacao(parse(id, req.params.id), uid(req), parse(personalizacaoBody, req.body))),
    reporPersonalizacao: async (req, res) => { await s.reporPersonalizacao(parse(id, req.params.id), uid(req)); res.status(204).end(); },

    members: async (req, res) => res.json(await s.members(parse(id, req.params.id), uid(req))),
    membership: async (req, res) => res.json(await s.membership(parse(id, req.params.id), parse(id, req.params.userId), uid(req))),
    removeMember: async (req, res) => { await s.removeMember(parse(id, req.params.id), parse(id, req.params.userId), uid(req)); res.status(204).end(); },
    invite: async (req, res) => res.status(201).json(await s.invite(parse(id, req.params.id), uid(req), parse(z.object({ username: z.string().min(2) }), req.body).username, req.token)),
    join: async (req, res) => res.status(201).json(await s.join(uid(req), parse(z.object({ code: z.string().length(6) }), req.body).code, req.user.username)),

    listSessions: async (req, res) => res.json(await s.listSessions(parse(id, req.params.id), uid(req))),
    createSession: async (req, res) => res.status(201).json(await s.createSession(parse(id, req.params.id), uid(req), parse(sessionBody, req.body))),
    updateSession: async (req, res) => res.json(await s.updateSession(parse(id, req.params.sessionId), uid(req), parse(sessionPatch, req.body))),
    removeSession: async (req, res) => { await s.removeSession(parse(id, req.params.sessionId), uid(req)); res.status(204).end(); },
    setAttendance: async (req, res) => res.json(await s.setAttendance(parse(id, req.params.sessionId), uid(req), parse(z.object({ status: z.enum(['presente', 'ausente']) }), req.body).status)),

    listDiario: async (req, res) => res.json(await s.listDiario(parse(id, req.params.id), uid(req))),
    createRegisto: async (req, res) => res.status(201).json(await s.createRegisto(parse(id, req.params.id), uid(req), parse(registoBody, req.body))),
    updateRegisto: async (req, res) => res.json(await s.updateRegisto(parse(id, req.params.id), parse(id, req.params.registoId), uid(req), parse(registoPatch, req.body))),
    removeRegisto: async (req, res) => { await s.removeRegisto(parse(id, req.params.id), parse(id, req.params.registoId), uid(req)); res.status(204).end(); },

    listNotes: async (req, res) => res.json(await s.listNotes(uid(req), req.query.campaignId ? parse(id, req.query.campaignId) : undefined)),
    getNote: async (req, res) => res.json(await s.getNote(parse(id, req.params.noteId), uid(req))),
    createNote: async (req, res) => res.status(201).json(await s.createNote(uid(req), parse(noteBody, req.body))),
    updateNote: async (req, res) => res.json(await s.updateNote(parse(id, req.params.noteId), uid(req), parse(noteBody.omit({ campaignId: true }).partial(), req.body))),
    removeNote: async (req, res) => { await s.removeNote(parse(id, req.params.noteId), uid(req)); res.status(204).end(); },
  };
}
