import type { Opcao } from '../tipos';

/** Regras de criação de D&D 5e (2024) que o assistente precisa. Os atributos guardam a pontuação (3 a 20). */

export type Pontuacoes = Record<string, number>;
export type Geracao = 'matriz' | 'compra' | 'dados';

export const ATRIBUTOS = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const;
export const MATRIZ_PADRAO = [15, 14, 13, 12, 10, 8];
export const PONTOS_COMPRA = 27;
/** Custo de cada pontuação na compra por pontos (8 a 15). */
const CUSTO: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export const modificador = (pontuacao: number) => Math.floor((pontuacao - 10) / 2);
export const proficiencia = (nivel: number) => 2 + Math.floor((Math.max(1, nivel) - 1) / 4);
export const pvIniciais = (dadoVida: number, con: number) => Math.max(1, dadoVida + modificador(con));

export const custoCompra = (p: Pontuacoes) => ATRIBUTOS.reduce((t, a) => t + (CUSTO[p[a] ?? 8] ?? Infinity), 0);

export function problemasAtributos(geracao: Geracao, p: Pontuacoes): string[] {
  const valores = ATRIBUTOS.map((a) => p[a]);
  if (valores.some((v) => v === undefined)) return ['Falta dar valor a todos os atributos.'];
  if (geracao === 'matriz') {
    const usados = [...valores].sort((a, b) => b - a);
    return usados.every((v, i) => v === MATRIZ_PADRAO[i]) ? [] : ['Usa cada valor da matriz (15, 14, 13, 12, 10, 8) uma vez.'];
  }
  if (geracao === 'compra') {
    if (valores.some((v) => v < 8 || v > 15)) return ['Na compra por pontos, cada atributo fica entre 8 e 15.'];
    const custo = custoCompra(p);
    return custo > PONTOS_COMPRA ? [`Gastaste ${custo} pontos; o máximo é ${PONTOS_COMPRA}.`] : [];
  }
  return valores.some((v) => v < 3 || v > 18) ? ['Com dados, cada atributo fica entre 3 e 18.'] : [];
}

/** Antecedente: +2 num e +1 noutro, ou +1 em três, sempre nos atributos dele e sem passar de 20. */
export function problemasAumentos(antecedente: Opcao, aumentos: Pontuacoes, base: Pontuacoes): string[] {
  const permitidos = new Set(antecedente.aumentos ?? []);
  const entradas = Object.entries(aumentos).filter(([, v]) => v > 0);
  const problemas: string[] = [];
  if (entradas.some(([a]) => !permitidos.has(a))) problemas.push(`Só podes subir ${[...permitidos].join(', ')}.`);
  const forma = entradas.map(([, v]) => v).sort().join(',');
  if (forma !== '1,2' && forma !== '1,1,1') problemas.push('Escolhe +2 e +1, ou +1 em três atributos.');
  if (entradas.some(([a, v]) => (base[a] ?? 0) + v > 20)) problemas.push('Nenhum atributo pode passar de 20.');
  return problemas;
}

export const comAumentos = (base: Pontuacoes, aumentos: Pontuacoes): Pontuacoes =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, (base[a] ?? 8) + (aumentos[a] ?? 0)]));
