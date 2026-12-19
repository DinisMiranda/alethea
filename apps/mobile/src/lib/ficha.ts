import { modificador } from './sistemas/dnd5e/regras';
import type { Sistema, SistemaId } from './sistemas';
import type { Resource } from './types';

/** Lógica da ficha genérica (S3): como mostrar recursos e atributos e o que se vai lançar. Sem React. */

export type Forma = 'barra' | 'quadrados' | 'pontos';
export type RecursoFicha = { chave: string; nome: string; descricao?: string; atual: number; maximo: number; forma: Forma };

/** Em Vampiro, o dano e a Fome marcam-se em caixas, como na ficha em papel. */
const QUADRADOS: Partial<Record<SistemaId, string[]>> = { vtm5: ['vitalidade', 'vontade', 'fome'] };
/** Recursos que são sempre barra, mesmo com máximo baixo. */
const BARRAS = ['pv', 'pe', 'pm', 'san', 'sorte'];

export function formaRecurso(sistema: SistemaId, chave: string, maximo: number): Forma {
  if (QUADRADOS[sistema]?.includes(chave)) return 'quadrados';
  return BARRAS.includes(chave) || maximo > 10 ? 'barra' : 'pontos';
}

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Os recursos da ficha pela ordem do catálogo; os que o catálogo não conhece vão no fim. */
export function recursosDaFicha(sistema: Sistema, resources: Partial<Record<string, Resource>> | undefined): RecursoFicha[] {
  if (!resources) return [];
  const conhecidos = sistema.recursos.map((r) => r.chave);
  const chaves = [...conhecidos.filter((k) => resources[k]), ...Object.keys(resources).filter((k) => !conhecidos.includes(k))];
  return chaves.flatMap((chave) => {
    const r = resources[chave];
    if (!r) return [];
    const cat = sistema.recursos.find((x) => x.chave === chave);
    return [{ chave, nome: cat?.nome ?? capitalizar(chave), descricao: cat?.descricao, atual: r.atual, maximo: r.maximo, forma: formaRecurso(sistema.id, chave, r.maximo) }];
  });
}

const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '+0');
const soma = (n: number) => (n > 0 ? ` + ${n}` : n < 0 ? ` − ${-n}` : '');

/** Como se escreve um atributo em cada sistema (D&D: modificador sobre pontuação; Cthulhu: valor, ½ e ⅕). */
export function notacaoAtributo(sistema: SistemaId, valor: number): { grande: string; pequeno?: string } {
  if (sistema === 'dnd5e') return { grande: sinal(modificador(valor)), pequeno: String(valor) };
  if (sistema === 'coc7') return { grande: String(valor), pequeno: `½ ${Math.floor(valor / 2)} · ⅕ ${Math.floor(valor / 5)}` };
  return { grande: String(valor) };
}

export type OpcoesTeste = { vantagem?: 'vantagem' | 'desvantagem'; fome?: number; pericia?: boolean; dadosBonus?: number };

/** O que se vai lançar, para a Sheet de teste: "1d20 + 5", "6 dados · 2 de Fome", "1d100 ≤ 60". */
export function descreverTeste(sistema: SistemaId, valor: number, bonus: number, o: OpcoesTeste): string {
  if (sistema === 'ordem') return valor > 0 ? `${valor}d20, fica o maior${soma(bonus)}` : `2d20, fica o menor${soma(bonus)}`;
  if (sistema === 'vtm5') {
    const n = Math.max(1, valor + bonus);
    const fome = Math.min(o.fome ?? 0, n);
    return fome ? `${n} dados · ${fome} de Fome` : `${n} dados`;
  }
  if (sistema === 'coc7') {
    const alvo = o.pericia ? bonus : valor;
    const d = o.dadosBonus ?? 0;
    return `1d100 ≤ ${alvo}${d > 0 ? ` · ${d} de bónus` : d < 0 ? ` · ${-d} de penalização` : ''}`;
  }
  const mod = (sistema === 'dnd5e' ? modificador(valor) : valor) + bonus;
  const dado = o.vantagem === 'vantagem' ? '2d20, fica o maior' : o.vantagem === 'desvantagem' ? '2d20, fica o menor' : '1d20';
  return `${dado}${soma(mod)}`;
}

export type TomGrau = 'marca' | 'sucesso' | 'secundario' | 'perigo' | 'aviso';
const GRAUS: Record<string, [string, TomGrau, boolean]> = {
  sucesso_critico: ['Sucesso crítico', 'marca', true],
  critico: ['Crítico', 'marca', true],
  extremo: ['Sucesso extremo', 'sucesso', false],
  dificil: ['Sucesso difícil', 'sucesso', false],
  normal: ['Sucesso normal', 'sucesso', false],
  sucesso: ['Sucesso', 'sucesso', false],
  falha: ['Falha', 'secundario', false],
  falha_critica: ['Falha crítica', 'perigo', false],
  desastre: ['Desastre', 'perigo', false],
  critico_confuso: ['Crítico confuso', 'aviso', true],
  falha_bestial: ['Falha bestial', 'perigo', false],
};

export function textoGrau(grau: string | undefined | null) {
  const g = grau ? GRAUS[grau] : undefined;
  return g ? { texto: g[0], tom: g[1], destaque: g[2] } : null;
}

/** Escala dos atributos de cada sistema e o valor com que começam no formulário manual. */
const FAIXAS: Record<SistemaId, { min: number; max: number; inicial: number }> = {
  dnd5e: { min: 3, max: 20, inicial: 10 },
  coc7: { min: 1, max: 99, inicial: 50 },
  vtm5: { min: 1, max: 5, inicial: 1 },
  ordem: { min: 0, max: 5, inicial: 1 },
  pf2e: { min: -5, max: 10, inicial: 0 },
  t20: { min: -5, max: 10, inicial: 0 },
  proprio: { min: 0, max: 20, inicial: 0 },
};
export const faixaAtributo = (id: SistemaId) => FAIXAS[id];
