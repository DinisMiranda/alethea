import { CHAVES, diferencas, type Ajuste, type Contagem, type Personalizacao } from '@/lib/sistemas/personalizacao';
import type { Sistema } from '@/lib/sistemas';

/** Uma secção do editor: as listas do catálogo, as opções de cada escolha (origem, classe, clã…) e o guia. */
export type IdSecao = 'atributos' | 'pericias' | 'recursos' | 'referencias' | 'guia' | `opcoes:${string}`;
export type Item = Record<string, unknown>;

export type DefSecao = {
  id: IdSecao;
  titulo: string;
  /** Para "Nova perícia", "Acrescentar perícia"… */
  singular: string;
  feminino: boolean;
  grupo: 'Regras' | 'Escolhas na criação' | 'À mesa';
  base: Item[];
  chave: (i: Item) => string;
  /** O máximo de itens que o servidor aceita nesta lista. */
  maximo: number;
};

const k = <T,>(f: (t: T) => string) => f as unknown as (i: Item) => string;

export function secoesDe(base: Sistema): DefSecao[] {
  const lista = (id: IdSecao, titulo: string, singular: string, feminino: boolean, grupo: DefSecao['grupo'], itens: unknown[], chave: (i: Item) => string, maximo: number): DefSecao =>
    ({ id, titulo, singular, feminino, grupo, base: itens as Item[], chave, maximo });
  return [
    lista('atributos', 'Atributos', 'atributo', false, 'Regras', base.atributos, k(CHAVES.atributos), 12),
    lista('pericias', 'Perícias', 'perícia', true, 'Regras', base.pericias, k(CHAVES.pericias), 80),
    lista('recursos', 'Recursos', 'recurso', false, 'Regras', base.recursos, k(CHAVES.recursos), 8),
    ...base.escolhas.map((e) => lista(`opcoes:${e.id}`, e.titulo, 'opção', true, 'Escolhas na criação', e.opcoes, k(CHAVES.opcoes), 40)),
    lista('referencias', 'Referências rápidas', 'referência', true, 'À mesa', base.referencias, k(CHAVES.referencias), 10),
    { id: 'guia', titulo: 'Guia', singular: 'frase', feminino: true, grupo: 'À mesa', base: [], chave: () => '', maximo: 0 },
  ];
}

export function ajusteDe(p: Personalizacao, id: IdSecao): Ajuste<Item> | undefined {
  if (id === 'guia') return undefined;
  if (id.startsWith('opcoes:')) return p.opcoes?.[id.slice(7)] as Ajuste<Item> | undefined;
  return p[id as 'atributos'] as Ajuste<Item> | undefined;
}

/** O rascunho com o ajuste de uma secção trocado (undefined volta a herdar do livro). */
export function comAjuste(p: Personalizacao, id: IdSecao, a: Ajuste<Item> | undefined): Personalizacao {
  if (id === 'guia') return p;
  if (id.startsWith('opcoes:')) {
    const opcoes = { ...p.opcoes };
    if (a) opcoes[id.slice(7)] = a as never; else delete opcoes[id.slice(7)];
    const { opcoes: _fora, ...resto } = p;
    return Object.keys(opcoes).length ? { ...resto, opcoes } : resto;
  }
  const { [id as 'atributos']: _fora, ...resto } = p;
  return a ? { ...resto, [id]: a } : resto;
}

/** Quantas mudanças cada secção tem (para a meta da lista). */
export function contagemDe(d: ReturnType<typeof diferencas>, id: IdSecao): Contagem | null {
  if (id === 'guia') return null;
  if (id.startsWith('opcoes:')) return d.opcoes[id.slice(7)] ?? null;
  return d[id as 'atributos'];
}

/** Nada além da versão: equivale a não ter personalização (guarda-se com DELETE). */
export const vazia = (p: Personalizacao) => Object.keys(p).every((c) => c === 'v' || p[c as keyof Personalizacao] === undefined);
