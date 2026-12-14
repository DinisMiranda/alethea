import type { Roll } from '../types';
import { eDado, ler } from './expressao';

/** Um dado na mesa. `valor` vem do servidor (sem valor: ainda está na mão). */
export type TipoDado = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20';
export type Variante = 'normal' | 'dezenas' | 'unidades';
export type CorDadoNome = 'osso' | 'fome';
export type DadoDef = { tipo: TipoDado; variante: Variante; cor: CorDadoNome; valor?: number; descartado?: boolean };

const SOLIDOS = [4, 6, 8, 10, 12, 20];

/** Valor do servidor → face do sólido (no d100 o 0 é a face "10"). */
export function valorDaFace(variante: Variante, valor: number) {
  if (variante === 'dezenas') return Math.floor((valor % 100) / 10) || 10;
  if (variante === 'unidades') return valor % 10 || 10;
  return valor;
}

/** Texto de uma face: o d10 normal vai de 1 a 10; no d100 as dezenas mostram 00–90 e as unidades 0–9. */
export function rotulo(variante: Variante, face: number) {
  if (variante === 'dezenas') return `${face % 10}0`;
  if (variante === 'unidades') return `${face % 10}`;
  return `${face}`;
}

function dadosDoTermo(lados: number, valores: (number | undefined)[], cor: CorDadoNome, fora: boolean[] = []): DadoDef[] {
  if (lados === 100) {
    return valores.flatMap((v, i) => [
      { tipo: 'd10' as const, variante: 'dezenas' as const, cor, valor: v, descartado: fora[i] },
      { tipo: 'd10' as const, variante: 'unidades' as const, cor, valor: v, descartado: fora[i] },
    ]);
  }
  if (!SOLIDOS.includes(lados)) return []; // d2 e d3 só em texto
  return valores.map((v, i) => ({ tipo: `d${lados}` as TipoDado, variante: 'normal' as const, cor, valor: v, descartado: fora[i] }));
}

/** Quais valores não contam (kh/kl): os que sobram depois de tirar os que ficam, um a um. */
export function descartados(t: { rolls: number[]; kept: number[] }) {
  if (!t.kept.length || t.kept.length === t.rolls.length) return t.rolls.map(() => false);
  const fica = [...t.kept];
  return t.rolls.map((v) => {
    const k = fica.indexOf(v);
    if (k < 0) return true;
    fica.splice(k, 1);
    return false;
  });
}

const eFome = (expression: string) => /fome/.test(expression);

/** Os dados que o servidor lançou, prontos para a mesa (Fome no fim, como na mão). */
export function dadosDoRoll(roll: Roll): DadoDef[] {
  const modo = roll.detail.resultado?.modo;
  const out: DadoDef[] = [];
  for (const t of roll.detail.terms ?? []) {
    const m = /(\d*)d(\d+)/.exec(t.expression);
    if (!m || !t.rolls.length) continue;
    const lados = Number(m[2]), cor: CorDadoNome = eFome(t.expression) ? 'fome' : 'osso', fora = descartados(t);
    if (lados === 100 && modo === 'd100') {
      // Call of Cthulhu: um d10 de unidades e uma dezena por cada valor (bónus e penalização).
      out.push({ tipo: 'd10', variante: 'unidades', cor, valor: (t.kept[0] ?? t.rolls[0]) % 10, descartado: false });
      t.rolls.forEach((v, i) => out.push({ tipo: 'd10', variante: 'dezenas', cor, valor: v, descartado: fora[i] }));
    } else out.push(...dadosDoTermo(lados, t.rolls, cor, fora));
  }
  return out.sort((a, b) => Number(a.cor === 'fome') - Number(b.cor === 'fome'));
}

export type Chip = { texto: string; fora: boolean; fome: boolean; dez: boolean } | { texto: string; constante: true };

/** Um quadrado por dado na placa do resultado; as constantes ficam em texto. */
export function chipsDoRoll(roll: Roll): Chip[] {
  const pool = roll.detail.resultado?.modo === 'pool';
  return (roll.detail.terms ?? []).flatMap((t): Chip[] => {
    if (!t.rolls.length) return [{ texto: `${t.sign < 0 ? '−' : '+'}${t.value}`, constante: true }];
    const fora = descartados(t), fome = eFome(t.expression);
    return t.rolls.map((v, i) => ({ texto: `${v}`, fora: fora[i], fome, dez: pool && v === 10 }));
  });
}

/** Os dados da mão, lidos da expressão. Com erro na expressão não há plano (null). */
export function planoDaExpressao(expr: string): DadoDef[] | null {
  const { termos, erro } = ler(expr);
  if (erro) return null;
  return termos.filter(eDado).flatMap((t) => dadosDoTermo(t.lados, Array(t.n).fill(undefined), 'osso'));
}

export type ModoTeste = 'd20' | 'ordem' | 'pool' | 'd100' | '2d6';
const varios = (n: number, d: DadoDef) => Array.from({ length: n }, () => ({ ...d }));

/** O que um teste da ficha vai lançar, para a mão mostrar antes do resultado (o servidor manda no fim). */
export function planoDoTeste(modo: ModoTeste, o: { valor?: number; bonus?: number; fome?: number; vantagem?: string; dadosBonus?: number }): DadoDef[] {
  const d20: DadoDef = { tipo: 'd20', variante: 'normal', cor: 'osso' };
  if (modo === 'ordem') return varios((o.valor ?? 0) > 0 ? o.valor! : 2, d20);
  if (modo === 'pool') {
    const n = Math.max(1, (o.valor ?? 0) + (o.bonus ?? 0)), fome = Math.min(o.fome ?? 0, n);
    return [...varios(n - fome, { tipo: 'd10', variante: 'normal', cor: 'osso' }), ...varios(fome, { tipo: 'd10', variante: 'normal', cor: 'fome' })];
  }
  if (modo === 'd100') {
    return [{ tipo: 'd10', variante: 'unidades', cor: 'osso' }, ...varios(1 + Math.abs(o.dadosBonus ?? 0), { tipo: 'd10', variante: 'dezenas', cor: 'osso' })];
  }
  if (modo === '2d6') return varios(2, { tipo: 'd6', variante: 'normal', cor: 'osso' });
  return varios(o.vantagem === 'vantagem' || o.vantagem === 'desvantagem' ? 2 : 1, d20);
}

/** "2d20kh1 [7, 14] fica 14 · +5"; os de Fome aparecem como "Fome [1, 7]". */
export function detalheTexto(roll: Roll) {
  return (roll.detail.terms ?? [])
    .map((t) => {
      if (!t.rolls.length) return `${t.sign < 0 ? '−' : '+'}${t.value}`;
      const fica = t.kept.length && t.kept.length !== t.rolls.length ? ` fica ${t.kept.join(', ')}` : '';
      return `${eFome(t.expression) ? 'Fome' : t.expression.replace(/^[+-]/, '')} [${t.rolls.join(', ')}]${fica}`;
    })
    .join(' · ');
}
