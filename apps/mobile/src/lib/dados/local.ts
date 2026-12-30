import { sistemaDe, type SistemaId } from '../sistemas';
import type { Character, Roll, RollBody } from '../types';
import { eDado, ler } from './expressao';

/**
 * Lançamentos sem ligação (RNF06): as mesmas regras do serviço Dados (services/dice/app/services: dice_parser.py e
 * resolucao.py), aplicadas no aparelho. Quem muda uma regra num lado tem de a mudar no outro.
 * O resultado é só para quem lançou: nunca vai para o servidor nem para a mesa.
 */
export class ErroLancamento extends Error {}

type Termo = NonNullable<Roll['detail']['terms']>[number];
type Resultado = NonNullable<Roll['detail']['resultado']>;
type Lancado = { expression: string; total: number; terms: Termo[]; resultado?: Resultado };
export type Aleatorio = () => number;

const entre = (min: number, max: number, rnd: Aleatorio) => min + Math.floor(rnd() * (max - min + 1));
const varios = (n: number, lados: number, rnd: Aleatorio) => Array.from({ length: n }, () => entre(1, lados, rnd));
const comSinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : '');

export function lancarExpressao(expr: string, rnd: Aleatorio = Math.random): Lancado {
  const { termos, erro } = ler(expr);
  if (erro || !termos.length) throw new ErroLancamento(erro ?? 'Escreve uma expressão, por exemplo 1d20+3.');
  const terms = termos.map((t): Termo => {
    if (!eDado(t)) return { expression: `${t.k}`, sign: t.sinal, rolls: [], kept: [], value: t.k };
    const rolls = varios(t.n, t.lados, rnd);
    let kept = rolls;
    if (t.keep) {
      const kn = t.kn ?? 0;
      if (kn < 1 || kn > t.n) throw new ErroLancamento('O número de dados a manter tem de estar entre 1 e o número de dados.');
      kept = [...rolls].sort((a, b) => (t.keep === 'kh' ? b - a : a - b)).slice(0, kn);
    }
    return { expression: `${t.n}d${t.lados}${t.keep ? `${t.keep}${t.kn}` : ''}`, sign: t.sinal, rolls, kept, value: kept.reduce((a, b) => a + b, 0) };
  });
  return { expression: expr.replace(/\s+/g, '').toLowerCase(), total: terms.reduce((a, t) => a + t.sign * t.value, 0), terms };
}

export function grauD20(total: number, cd: number, natural: number, graus = false): string {
  if (!graus) return total >= cd ? 'sucesso' : 'falha';
  let i = total >= cd + 10 ? 3 : total >= cd ? 2 : total <= cd - 10 ? 0 : 1;
  if (natural === 20) i = Math.min(3, i + 1);
  else if (natural === 1) i = Math.max(0, i - 1);
  return ['falha_critica', 'falha', 'sucesso', 'sucesso_critico'][i];
}

export function grauD100(rolado: number, valor: number): string {
  if (rolado === 1) return 'critico';
  if (rolado === 100 || (valor < 50 && rolado >= 96)) return 'desastre';
  if (rolado <= Math.floor(valor / 5)) return 'extremo';
  if (rolado <= Math.floor(valor / 2)) return 'dificil';
  return rolado <= valor ? 'normal' : 'falha';
}

function lancarD100(valor: number, liquido: number, rnd: Aleatorio): Lancado {
  const unidades = entre(0, 9, rnd);
  const rolls = Array.from({ length: 1 + Math.abs(liquido) }, () => entre(0, 9, rnd) * 10 + unidades || 100);
  const total = liquido > 0 ? Math.min(...rolls) : liquido < 0 ? Math.max(...rolls) : rolls[0];
  return {
    expression: '1d100', total, terms: [{ expression: '1d100', sign: 1, rolls, kept: [total], value: total }],
    resultado: { modo: 'd100', alvo: valor, grau: grauD100(total, valor) },
  };
}

function lancarPool(dados: number, dadosFome: number, dificuldade: number, rnd: Aleatorio): Lancado {
  const n = Math.max(1, Math.min(dados, 30)), fome = Math.max(0, Math.min(dadosFome, n)), alvo = Math.max(dificuldade, 1);
  const todos = varios(n, 10, rnd), deFome = todos.slice(0, fome), normais = todos.slice(fome);
  const pares = Math.floor(todos.filter((d) => d === 10).length / 2);
  const sucessos = todos.filter((d) => d >= 6).length + 2 * pares;
  const passou = sucessos >= alvo;
  const grau = passou ? (pares ? (deFome.includes(10) ? 'critico_confuso' : 'critico') : 'sucesso') : deFome.includes(1) ? 'falha_bestial' : 'falha';
  const terms: Termo[] = [{ expression: `${n - fome}d10`, sign: 1, rolls: normais, kept: [], value: sucessos }];
  if (fome) terms.push({ expression: `${fome}d10 fome`, sign: 1, rolls: deFome, kept: [], value: 0 });
  return { expression: `${n}d10`, total: sucessos, terms, resultado: { modo: 'pool', sucessos, alvo, grau, fome: deFome } };
}

const MODO: Partial<Record<SistemaId, Resultado['modo']>> = { dnd5e: 'd20', pf2e: 'd20', t20: 'd20', ordem: 'ordem', coc7: 'd100', vtm5: 'pool' };

function lancarTeste(ficha: Character, b: RollBody, rnd: Aleatorio): Lancado {
  const valor = ficha.attributes?.[b.attribute ?? ''];
  if (valor === undefined) throw new ErroLancamento('Não encontrei esse atributo na ficha.');
  const pericia = b.skill ? ficha.skills.find((s) => s.nome.toLowerCase() === b.skill!.toLowerCase()) : undefined;
  if (b.skill && !pericia) throw new ErroLancamento('Não encontrei essa perícia na ficha.');
  const bonus = pericia?.bonus ?? 0, cd = b.difficulty, sid = sistemaDe(ficha.system);
  const modo = MODO[sid] ?? b.mode ?? 'd20';

  if (modo === 'd100') return lancarD100(b.skill ? bonus : valor, (b.bonusDice ?? 0) - (b.penaltyDice ?? 0), rnd);
  if (modo === 'pool') return lancarPool(valor + bonus, b.hunger ?? ficha.resources?.fome?.atual ?? 0, cd ?? 1, rnd);
  if (modo === 'ordem') {
    const r = lancarExpressao(`${valor > 0 ? `${valor}d20kh1` : '2d20kl1'}${comSinal(bonus)}`, rnd);
    return { ...r, resultado: { modo, ...(cd === undefined ? {} : { alvo: cd, grau: grauD20(r.total, cd, 0) }) } };
  }
  const mod = sid === 'dnd5e' ? Math.floor((valor - 10) / 2) : valor;
  const dado = b.advantage === 'vantagem' ? '2d20kh1' : b.advantage === 'desvantagem' ? '2d20kl1' : '1d20';
  const r = lancarExpressao(`${dado}${comSinal(mod + bonus)}`, rnd);
  const natural = r.terms[0].kept[0];
  return { ...r, resultado: { modo, natural, ...(cd === undefined ? {} : { alvo: cd, grau: grauD20(r.total, cd, natural, sid === 'pf2e') }) } };
}

/** Um lançamento no formato do serviço Dados, marcado como local. `ficha` só é precisa nos testes de atributo ou perícia. */
export function lancarLocal(b: RollBody, o: { ficha?: Character; username: string; agora?: Date; rnd?: Aleatorio }): Roll {
  const rnd = o.rnd ?? Math.random, agora = o.agora ?? new Date();
  const teste = !!(b.characterId && b.attribute);
  if (teste && !o.ficha) throw new ErroLancamento('Esta ficha não está guardada no aparelho.');
  const r = teste ? lancarTeste(o.ficha!, b, rnd) : lancarExpressao(b.expression ?? '', rnd);
  return {
    id: `local-${agora.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    username: o.username, label: b.label ?? (teste ? b.skill ?? b.attribute! : null),
    expression: r.expression, total: r.total,
    detail: { terms: r.terms, ...(r.resultado ? { resultado: r.resultado } : {}) },
    createdAt: agora.toISOString(), local: true,
  };
}
