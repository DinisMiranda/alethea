import { z } from 'zod';

/**
 * Personalização do sistema de uma campanha (formato v1): uma camada que a app aplica por cima do catálogo base.
 * O servidor valida a forma e os limites; as referências cruzadas (perícia → atributo) valida-as a app.
 * O que não está aqui (resolução dos testes, dado base, nome, licença, assistente) cai: a regra dos lançamentos
 * é do serviço Dados e escolhe-se pelo sistema da ficha.
 * Os mesmos limites estão em apps/mobile/src/lib/sistemas/personalizacao.ts: muda os dois juntos.
 */
export const LIMITES = {
  bytes: 64 * 1024,
  atributos: 12,
  pericias: 80,
  escolhas: 6,
  opcoes: 40,
  recursos: 8,
  referencias: 10,
  linhas: 20,
  guia: 20,
  textoGuia: 300,
  resumo: 600,
  nome: 60,
  descricao: 300,
  notas: 2000,
};

const PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);
const chave = (re, msg) => z.string().regex(re, msg).refine((s) => !PROIBIDAS.has(s), 'Chave reservada.');
const idOpcao = chave(/^[a-z0-9-]{1,40}$/, 'Identificador inválido (minúsculas, números e hífenes).');
const idAtributo = chave(/^[A-Z][A-Z0-9]{1,9}$/, 'Sigla inválida (2 a 10 maiúsculas).');
const chaveRecurso = chave(/^[a-z]{2,14}$/, 'Chave inválida (2 a 14 letras minúsculas).');
// Textos: sem caracteres de controlo nem de direção/largura zero (nomes "iguais" que enganam), em NFC.
const INVISIVEIS = /[\p{Cc}\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/u;
const texto = (max) => z.string().transform((s) => s.normalize('NFC')).pipe(z.string().max(max).refine((s) => !INVISIVEIS.test(s.replace(/[\n\t]/g, '')), 'Caracteres invisíveis ou de controlo.'));
/** Nomes que também servem de chave (perícias, referências, escondidos): nunca as do protótipo. */
const nome = texto(LIMITES.nome).pipe(z.string().trim().min(1)).refine((s) => !PROIBIDAS.has(s), 'Nome reservado.');
const descricao = texto(LIMITES.descricao).default('');
const curto = nome;

const atributo = z.object({ id: idAtributo, nome, descricao });
const pericia = z.object({ nome, atributo: idAtributo, descricao });
const opcao = z.object({
  id: idOpcao,
  nome,
  descricao,
  pericias: z.array(nome).max(20).optional(),
  detalhes: z.array(texto(120).pipe(z.string().trim().min(1))).max(10).optional(),
  escolherPericias: z.object({ quantas: z.number().int().min(0).max(20), de: z.array(nome).max(LIMITES.pericias).optional() }).optional(),
  aumentos: z.array(idAtributo).max(LIMITES.atributos).optional(),
  dadoVida: z.number().int().min(2).max(20).optional(),
  salvaguardas: z.array(idAtributo).max(LIMITES.atributos).optional(),
});
const escolha = z.object({ id: idOpcao, titulo: curto, ajuda: descricao, opcoes: z.array(opcao).max(LIMITES.opcoes).default([]) });
const recurso = z.object({ chave: chaveRecurso, nome, descricao });
const referencia = z.object({
  titulo: curto,
  linhas: z.array(z.object({ rotulo: nome, valor: texto(LIMITES.textoGuia).pipe(z.string().trim().min(1)) })).max(LIMITES.linhas),
});

/** Uma lista do catálogo: herdada (ausente), ajustada (itens novos ou alterados, e escondidos) ou substituída. */
function ajuste(item, max, chaveDe) {
  const repetidos = (itens, ctx) => {
    const vistos = new Set();
    for (const i of itens ?? []) {
      const k = chaveDe(i).normalize('NFC').toLowerCase();
      if (vistos.has(k)) ctx.addIssue({ code: 'custom', message: `Item repetido: ${chaveDe(i)}.` });
      vistos.add(k);
    }
  };
  return z.discriminatedUnion('modo', [
    z.object({ modo: z.literal('ajustar'), itens: z.array(item).max(max).optional(), esconder: z.array(nome).max(200).optional() }),
    z.object({ modo: z.literal('substituir'), itens: z.array(item).max(max) }),
  ]).superRefine((a, ctx) => repetidos(a.itens, ctx));
}

const textoGuia = z.array(texto(LIMITES.textoGuia).pipe(z.string().trim().min(1))).max(LIMITES.guia);

export const personalizacaoBody = z.object({
  v: z.literal(1),
  titulo: texto(LIMITES.nome).pipe(z.string().trim()).optional(),
  notas: texto(LIMITES.notas).optional(),
  geracao: texto(LIMITES.textoGuia * 2).optional(),
  niveis: texto(LIMITES.textoGuia * 2).optional(),
  atributos: ajuste(atributo, LIMITES.atributos, (a) => a.id).optional(),
  pericias: ajuste(pericia, LIMITES.pericias, (p) => p.nome).optional(),
  escolhas: ajuste(escolha, LIMITES.escolhas, (e) => e.id).optional(),
  // Opções de cada escolha (origem, classe, clã…), pela id da escolha.
  // As chaves confirmam-se no objeto recebido: o record do zod deixaria cair `__proto__` em silêncio.
  opcoes: z.unknown()
    .refine((r) => typeof r === 'object' && r !== null && Object.keys(r).every((k) => idOpcao.safeParse(k).success), 'Escolha inválida.')
    .pipe(z.record(idOpcao, ajuste(opcao, LIMITES.opcoes, (o) => o.id)).refine((r) => Object.keys(r).length <= LIMITES.escolhas, 'Demasiadas escolhas.'))
    .optional(),
  recursos: ajuste(recurso, LIMITES.recursos, (r) => r.chave).optional(),
  referencias: ajuste(referencia, LIMITES.referencias, (r) => r.titulo).optional(),
  guia: z.object({
    resumo: texto(LIMITES.resumo).optional(),
    comoJogar: textoGuia.optional(),
    mestre: textoGuia.optional(),
    jogadores: textoGuia.optional(),
    sessaoZero: textoGuia.optional(),
  }).optional(),
}).superRefine((p, ctx) => {
  if (Buffer.byteLength(JSON.stringify(p)) > LIMITES.bytes) ctx.addIssue({ code: 'custom', message: 'A personalização é demasiado grande (máximo 64 KB).' });
});

/** Uma personalização sem nada (só a versão e textos vazios) é o mesmo que não ter: repõe-se. */
export const personalizacaoVazia = (p) => Object.entries(p).every(([k, v]) => k === 'v' || v === undefined || v === '');
