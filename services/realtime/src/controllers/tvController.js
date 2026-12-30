import { z } from 'zod';
import { parse } from '../lib/errors.js';

const id = z.uuid('Identificador inválido.');
const campos = { iniciativa: z.boolean(), dados: z.boolean(), vidaInimigos: z.boolean() };
export const ligarBody = z.object({
  codigo: z.string().regex(/^\d{4}$/, 'O código tem 4 algarismos.'),
  campaignId: id,
  opcoes: z.object({ iniciativa: campos.iniciativa.default(true), dados: campos.dados.default(true), vidaInimigos: campos.vidaInimigos.default(false) }).prefault({}),
});
export const opcoesBody = z.object({ opcoes: z.object(campos).partial().refine((o) => Object.values(o).some((v) => v !== undefined), 'Nada para mudar.') });

export function createTvController(s) {
  const quem = (req) => ({ userId: req.user.id, token: req.token });
  return {
    pedirCodigo: async (req, res) => res.status(201).json(await s.pedirCodigo()),
    estado: async (req, res) => res.json(await s.estado((req.headers.authorization ?? '').replace(/^Bearer /, ''))),
    ligar: async (req, res) => res.json(await s.ligar(parse(ligarBody, req.body), quem(req))),
    listar: async (req, res) => res.json(await s.listar(parse(id, req.query.campaignId), quem(req))),
    mudar: async (req, res) => res.json(await s.mudar(parse(id, req.params.id), parse(opcoesBody, req.body).opcoes, quem(req))),
    desligar: async (req, res) => { await s.desligar(parse(id, req.params.id), quem(req)); res.status(204).end(); },
  };
}
