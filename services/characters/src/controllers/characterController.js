import { z } from 'zod';
import { parse } from '../lib/errors.js';

const skill = z.object({
  // Ao reenviar a lista do GET, mantém o id da perícia (o GET devolve-o como _id).
  id: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  _id: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  nome: z.string().min(1).max(60),
  atributo: z.string().max(10).optional(),
  bonus: z.number().int().min(-99).max(198).default(0),
  treinada: z.boolean().default(false),
  treino: z.number().int().min(0).max(99).optional(),
  outro: z.number().int().min(-99).max(99).optional(),
});
const resource = z.object({ atual: z.number().int().min(0), maximo: z.number().int().min(1) });
/** Chave de um recurso (pv, fome, sorte…): só minúsculas, para não deixar passar $ nem . ao Mongo. */
export const recursoChave = z.string().regex(/^[a-z]{2,14}$/).refine((k) => !['constructor', 'prototype'].includes(k), 'Nome de recurso reservado.');
/** Imagens: só http(s) e a arte que vem com a app (alethea://retratos/…); nunca javascript: nem data:. */
const imagemUrl = z.url({ protocol: /^(https?|alethea)$/ }).max(500)
  .regex(/^(https?:\/\/|alethea:\/\/(retratos|capas|ilustracoes)\/[a-z0-9-]+$)/i, 'Imagem inválida.');
const body = z.object({
  name: z.string().trim().min(1).max(60),
  system: z.string().min(2).max(40),
  campaignId: z.uuid().optional(),
  avatarUrl: imagemUrl.optional(),
  origin: z.string().max(60).optional(),
  class: z.string().max(60).optional(),
  level: z.number().int().min(1).max(99).optional(),
  // -5 a 100 cobre todos os sistemas (D&D até 30, Cthulhu em percentagem).
  // Chaves curtas (AGI, FOR…): o serviço Dados só aceita atributos até 12 caracteres.
  attributes: z.record(z.string().min(1).max(12), z.number().int().min(-5).max(100)).optional(),
  resources: z.record(recursoChave, resource).refine((r) => Object.keys(r).length <= 8, 'No máximo 8 recursos.').optional(),
  descricao: z.string().trim().max(500).optional(),
  historia: z.string().trim().max(5000).optional(),
  skills: z.array(skill).max(60).optional(),
  inventory: z.array(z.object({ nome: z.string().max(60), quantidade: z.number().int().min(1).max(999).default(1) })).max(100).optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
});
const curto = z.string().max(40).optional();
const items = {
  skills: skill,
  rituals: z.object({ nome: z.string().min(1).max(80), circulo: z.number().int().min(1).max(5).optional(), custo: curto, formulas: z.record(z.string().max(30), z.string().max(60)).optional(), descricao: z.string().max(2000).optional() }),
  weapons: z.object({ nome: z.string().min(1).max(80), dano: curto, critico: curto, alcance: curto, tipo: curto }),
};

const fichaId = z.string().regex(/^[a-f0-9]{24}$/, 'Identificador inválido.');
const idsInternos = z.string().transform((t) => t.split(',')).pipe(z.array(fichaId).min(1).max(50));
const recursoInterno = z.object({ campaignId: z.uuid(), atual: z.number().int() });

/** Exportados para os testes de validação. */
export const schemas = items;
export const characterBody = body;

export function createCharacterController(s) {
  const uid = (req) => req.user.id;
  return {
    list: async (req, res) => res.json(await s.list(uid(req), req.query.campaignId ? parse(z.uuid(), req.query.campaignId) : undefined, req.token)),
    get: async (req, res) => res.json(await s.get(req.params.id, uid(req), req.token)),
    create: async (req, res) => res.status(201).json(await s.create(uid(req), parse(body, req.body), req.token)),
    update: async (req, res) => res.json(await s.update(req.params.id, uid(req), parse(body.partial(), req.body), req.token)),
    remove: async (req, res) => { await s.remove(req.params.id, uid(req)); res.status(204).end(); },
    listItems: async (req, res) => res.json(await s.listItems(req.params.id, uid(req), req.params.list, req.token)),
    addItem: async (req, res) => {
      const schema = items[req.params.list];
      res.status(201).json(await s.addItem(req.params.id, uid(req), req.params.list, schema ? parse(schema, req.body) : req.body));
    },
    removeItem: async (req, res) => { await s.removeItem(req.params.id, uid(req), req.params.list, req.params.itemId); res.status(204).end(); },
    setResource: async (req, res) => res.json(await s.setResource(req.params.id, uid(req), parse(recursoChave, req.params.key), parse(z.object({ atual: z.number().int() }), req.body).atual)),

    internalResumo: async (req, res) => res.json(await s.internalResumo(parse(idsInternos, req.query.ids))),
    internalSetResource: async (req, res) => {
      const { campaignId, atual } = parse(recursoInterno, req.body);
      res.json(await s.internalSetResource(parse(fichaId, req.params.id), campaignId, parse(recursoChave, req.params.key), atual));
    },
  };
}
