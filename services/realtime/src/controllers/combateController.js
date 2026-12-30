import { z } from 'zod';
import { parse } from '../lib/errors.js';

const id = z.uuid('Identificador inválido.');
const versao = z.number().int().min(1);
const iniciativa = z.number().int().min(-99).max(999);
const pv = z.number().int().min(0).max(9999);
/** Nomes livres; repetidos (sem contar maiúsculas) caem. */
const condicoes = z.array(z.string().trim().min(1).max(40)).max(12)
  .transform((l) => l.filter((nome, i) => l.findIndex((o) => o.toLowerCase() === nome.toLowerCase()) === i));

export const criarBody = z.object({ campaignId: id });
const comum = { iniciativa: iniciativa.optional(), visivel: z.boolean().optional(), condicoes: condicoes.optional() };
export const juntarBody = z.object({
  versao,
  combatentes: z.array(z.union([
    z.strictObject({ characterId: z.string().regex(/^[a-f0-9]{24}$/, 'Ficha inválida.'), ...comum }),
    z.strictObject({ nome: z.string().trim().min(1).max(60), pvMaximo: pv.min(1).optional(), ...comum }),
  ], 'Cada combatente é uma ficha (characterId) ou um inimigo (nome).')).min(1).max(20),
});
export const combatentePatch = z.object({ versao, pvAtual: pv.optional(), condicoes: condicoes.optional(), visivel: z.boolean().optional() })
  .refine((b) => b.pvAtual !== undefined || b.condicoes || b.visivel !== undefined, 'Nada para mudar.');
export const iniciativaBody = z.object({
  versao,
  valores: z.record(id, iniciativa.nullable()).optional(),
  dado: z.number().int().min(2).max(100).default(20),
  bonus: z.record(id, z.number().int().min(-99).max(99)).optional(),
}).refine((b) => !(b.valores && b.bonus), 'Escreve os valores ou lança com bónus, não os dois.');
export const turnoBody = z.object({ versao, direcao: z.enum(['avancar', 'recuar']).default('avancar') });

export function createCombateController(s) {
  const quem = (req) => ({ userId: req.user.id, token: req.token });
  const combateId = (req) => parse(id, req.params.id);
  const cid = (req) => parse(id, req.params.cid);
  return {
    criar: async (req, res) => res.status(201).json(await s.criar(parse(criarBody, req.body).campaignId, quem(req))),
    aberto: async (req, res) => res.json(await s.aberto(parse(id, req.query.campaignId), quem(req))),
    juntar: async (req, res) => res.status(201).json(await s.juntar(combateId(req), quem(req), parse(juntarBody, req.body))),
    // Num DELETE a versão vai no URL: nem todos os clientes enviam corpo.
    tirar: async (req, res) => res.json(await s.tirar(combateId(req), cid(req), quem(req), parse(z.coerce.number().pipe(versao), req.query.versao))),
    mudarCombatente: async (req, res) => res.json(await s.mudarCombatente(combateId(req), cid(req), quem(req), parse(combatentePatch, req.body))),
    iniciativa: async (req, res) => res.json(await s.iniciativa(combateId(req), quem(req), parse(iniciativaBody, req.body))),
    turno: async (req, res) => res.json(await s.turno(combateId(req), quem(req), parse(turnoBody, req.body))),
    terminar: async (req, res) => res.json(await s.terminar(combateId(req), quem(req), parse(z.object({ versao }), req.body).versao)),
  };
}
