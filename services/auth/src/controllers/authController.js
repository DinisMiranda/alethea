import { z } from 'zod';
import { parse } from '../lib/errors.js';

const registerSchema = z.object({
  username: z.string().trim().min(2, 'Pelo menos 2 letras.').max(32).regex(/^[a-zA-Z0-9._-]+$/, 'Só letras, números, ponto, hífen e underscore.'),
  email: z.email('Email inválido.').transform((e) => e.toLowerCase()),
  password: z.string().min(8, 'Pelo menos 8 caracteres.').max(128),
});
const forgotSchema = z.object({ email: z.email('Email inválido.').transform((e) => e.toLowerCase()) });
const resetSchema = forgotSchema.extend({
  code: z.string().max(20).transform((c) => c.replace(/[\s-]/g, '').toUpperCase()).pipe(z.string().length(8, 'O código tem 8 caracteres.')),
  password: registerSchema.shape.password,
});
const passwordSchema = z.object({ atual: z.string().min(1, 'Escreve a palavra-passe atual.').max(128), nova: registerSchema.shape.password });
const loginSchema = z.object({ email: z.email().transform((e) => e.toLowerCase()), password: z.string().min(1) });
// As preferências são guardadas por junção rasa (preferences || novo). Por isso os subobjetos
// (notificacoes, acessibilidade) têm de vir inteiros: um pedido parcial apagaria os outros campos.
/** Imagens: só http(s) e a arte que vem com a app (alethea://retratos/…); nunca javascript: nem data:. */
const imagemUrl = z.url({ protocol: /^(https?|alethea)$/ }).max(500)
  .regex(/^(https?:\/\/|alethea:\/\/(retratos|capas|ilustracoes)\/[a-z0-9-]+$)/i, 'Imagem inválida.');

export const updateSchema = z.object({
  displayName: z.string().trim().min(1).max(64).optional(),
  preferences: z.object({
    idioma: z.enum(['pt-PT', 'en']).optional(),
    tema: z.enum(['claro', 'escuro', 'automatico']).optional(),
    sistemas: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
    tamanhoTexto: z.number().min(1).max(1.3).optional(),
    bio: z.string().trim().max(280).optional(),
    papelMesa: z.enum(['jogador', 'mestre', 'ambos']).optional(),
    avatar: imagemUrl.nullable().optional(),
    notificacoes: z.object({
      sessoes: z.boolean(),
      lembreteAtivo: z.boolean(),
      lembrete: z.enum(['1h', '1d']),
      convites: z.boolean(),
    }).optional(),
    acessibilidade: z.object({
      reduzirAnimacoes: z.boolean(),
      negrito: z.boolean(),
      vibrarDados: z.boolean(),
      altoContraste: z.boolean().optional(), // opcional: as versões mais antigas da app não o mandam
    }).optional(),
  }).optional(),
});

/** Camada de controlador: lê o pedido, valida e devolve a resposta com o código certo. */
export function createAuthController(service, recovery) {
  return {
    register: async (req, res) => res.status(201).json(await service.register(parse(registerSchema, req.body))),
    login: async (req, res) => res.json(await service.login(parse(loginSchema, req.body))),
    // Responde sem esperar pelo envio: nem a resposta nem o tempo dizem se o email tem conta.
    forgotPassword: (req, res) => {
      const { email } = parse(forgotSchema, req.body);
      // Só o código do erro: a mensagem do servidor de email pode trazer o endereço da pessoa.
      recovery.pedir(email).catch((err) => req.log.error({ codigo: err.code, resposta: err.responseCode }, 'falhou o pedido de recuperação'));
      res.status(202).json({ message: 'Se houver uma conta com esse email, vais receber um código.' });
    },
    resetPassword: async (req, res) => {
      const { email, code, password } = parse(resetSchema, req.body);
      await recovery.redefinir({ email, codigo: code, password });
      res.status(204).end();
    },
    me: async (req, res) => res.json(await service.me(req.user.id)),
    updateMe: async (req, res) => res.json(await service.updateMe(req.user.id, parse(updateSchema, req.body))),
    changePassword: async (req, res) => {
      await service.changePassword(req.user.id, parse(passwordSchema, req.body));
      res.status(204).end();
    },
    deleteMe: async (req, res) => {
      await service.deleteMe(req.user.id);
      res.status(204).end();
    },
    byUsername: async (req, res) => res.json(await service.findByUsername(req.params.username)),
  };
}
