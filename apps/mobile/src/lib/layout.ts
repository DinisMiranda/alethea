// Classes de largura da app: telemóvel (compacto), tablet ou janela média (medio) e PC ou iPad em paisagem (largo).
// Ficheiro puro (sem react-native) para poder ser testado; o hook está em useLayout.ts.

export type Classe = 'compacto' | 'medio' | 'largo';

export const BREAKPOINTS = { medio: 600, largo: 1024 } as const;

/** Larguras máximas do conteúdo fora do telemóvel: texto e formulários, listas e grelhas. */
export const LARGURA = { texto: 560, lista: 1040 } as const;

/** Largura da barra lateral de navegação (iPad e PC). */
export const LARGURA_RAIL = 96;

export function classeDe(width: number): Classe {
  if (width >= BREAKPOINTS.largo) return 'largo';
  if (width >= BREAKPOINTS.medio) return 'medio';
  return 'compacto';
}

type PorClasse<T> = { compacto: T; medio?: T; largo?: T };

/** Valor para a classe atual; se faltar, usa o da classe anterior (largo → medio → compacto). */
export function colunasPara<T>(classe: Classe, valores: PorClasse<T>): T {
  if (classe === 'largo') return valores.largo ?? valores.medio ?? valores.compacto;
  if (classe === 'medio') return valores.medio ?? valores.compacto;
  return valores.compacto;
}

export function temRail(classe: Classe): boolean {
  return classe !== 'compacto';
}
