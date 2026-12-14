/**
 * Expressões de dados no mesmo formato que o serviço Dados aceita ("2d20kh1 + 1d8 - 3").
 * No ecrã Dados a expressão é a fonte de verdade: a prateleira e o modificador só a reescrevem.
 */
export type Termo =
  | { sinal: 1 | -1; n: number; lados: number; keep?: 'kh' | 'kl'; kn?: number }
  | { sinal: 1 | -1; k: number };
export type TermoDado = Extract<Termo, { lados: number }>;

export const LADOS = [4, 6, 8, 10, 12, 20, 100] as const;
const VALIDOS = [2, 3, 4, 6, 8, 10, 12, 20, 100];
const TERMO = /([+-]?)(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))/iy;

export const eDado = (t: Termo): t is TermoDado => 'lados' in t;

export function ler(expr: string): { termos: Termo[]; erro: string | null } {
  const e = expr.replace(/\s+/g, '').toLowerCase();
  const termos: Termo[] = [];
  let pos = 0;
  while (pos < e.length) {
    TERMO.lastIndex = pos;
    const m = TERMO.exec(e);
    if (!m || m.index !== pos || m[0] === '' || (termos.length && !m[1])) {
      return { termos, erro: `Não percebi a expressão perto de '${e.slice(pos, pos + 6)}'.` };
    }
    const sinal = m[1] === '-' ? -1 : 1;
    if (m[6]) termos.push({ sinal, k: Number(m[6]) });
    else {
      const n = m[2] ? Number(m[2]) : 1, lados = Number(m[3]);
      if (!VALIDOS.includes(lados)) return { termos, erro: `Não há dados de ${lados} lados.` };
      if (n < 1 || n > 100) return { termos, erro: 'Podes lançar entre 1 e 100 dados de cada vez.' };
      termos.push(m[4] ? { sinal, n, lados, keep: m[4] as 'kh' | 'kl', kn: Number(m[5]) } : { sinal, n, lados });
    }
    pos = TERMO.lastIndex;
  }
  return { termos, erro: null };
}

export function escrever(termos: Termo[]): string {
  return termos
    .map((t, i) => {
      const s = t.sinal < 0 ? ' - ' : i ? ' + ' : '';
      return s + (eDado(t) ? `${t.n}d${t.lados}${t.keep ? `${t.keep}${t.kn}` : ''}` : `${t.k}`);
    })
    .join('')
    .trim()
    .replace(/^- /, '-');
}

/** Para ler: "2d20 fica o maior + 5", com o menos tipográfico. */
export const bonito = (expr: string) =>
  expr.replace(/\s*\+\s*/g, ' + ').replace(/\s*-\s*/g, ' − ').replace(/kh1\b/g, ' fica o maior').replace(/kl1\b/g, ' fica o menor').trim();

/** Junta (delta 1) ou tira (delta -1) um dado de `lados` à expressão. */
export function juntar(expr: string, lados: number, delta: 1 | -1): string {
  const { termos } = ler(expr);
  const t = termos.find((x): x is TermoDado => eDado(x) && x.lados === lados && x.sinal > 0 && !x.keep);
  if (t) {
    t.n += delta;
    if (t.n <= 0) termos.splice(termos.indexOf(t), 1);
  } else if (delta > 0) {
    const i = termos.findIndex((x) => !eDado(x));
    termos.splice(i < 0 ? termos.length : i, 0, { sinal: 1, n: 1, lados });
  }
  return escrever(termos);
}

export const modificador = (expr: string) =>
  ler(expr).termos.reduce((a, t) => (eDado(t) ? a : a + t.sinal * t.k), 0);

/** Soma `delta` ao modificador, juntando todas as constantes num só termo no fim. */
export function modificar(expr: string, delta: number): string {
  const { termos } = ler(expr);
  const mod = modificador(expr) + delta;
  const dados: Termo[] = termos.filter(eDado);
  if (mod) dados.push({ sinal: mod < 0 ? -1 : 1, k: Math.abs(mod) });
  return escrever(dados);
}

/** Quantos dados de `lados` há na mão (contador da prateleira). */
export const quantos = (expr: string, lados: number) =>
  ler(expr).termos.reduce((a, t) => (eDado(t) && t.lados === lados && t.sinal > 0 && !t.keep ? a + t.n : a), 0);
