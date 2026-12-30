import { modificador } from './sistemas/dnd5e/regras';
import type { Sistema, SistemaId } from './sistemas';
import type { Character, Combate, Combatente } from './types';

/** Lógica da mesa de combate (RF16). Sem React, para os testes. As regras dos turnos estão no serviço Tempo real. */

export const SAUDE: Record<NonNullable<Combatente['saude']>, string> = { ileso: 'Ileso', ferido: 'Ferido', critico: 'Muito ferido', caido: 'Caído' };

/**
 * Entre o que está no ecrã e o que chegou, qual vale. Uma resposta atrasada não desfaz uma mudança mais nova;
 * com a mesma versão fica a que chegou, porque os PV podem ter mudado na ficha.
 */
export function maisRecente(atual: Combate | null | undefined, novo: Combate | null): Combate | null {
  if (novo?.estado === 'terminado') return atual && atual.id !== novo.id ? atual : null;
  if (!atual || !novo) return novo;
  if (atual.id !== novo.id) return novo.createdAt >= atual.createdAt ? novo : atual;
  return novo.versao >= atual.versao ? novo : atual;
}

export const aJogar = (c: Combate) => c.combatentes.find((p) => p.id === c.turno) ?? null;

/** Quem joga depois. Sozinho no combate, ninguém. */
export function aSeguir(c: Combate): Combatente | null {
  const i = c.combatentes.findIndex((p) => p.id === c.turno);
  return i < 0 || c.combatentes.length < 2 ? null : c.combatentes[(i + 1) % c.combatentes.length];
}

/** É a vez de uma personagem de quem está a ver. Só para jogadores: o mestre conduz todos. */
export const minhaVez = (c: Combate, eu: string | undefined) =>
  c.estado === 'ativo' && c.papel === 'jogador' && !!eu && aJogar(c)?.ownerId === eu;

/** De quem é a vez, numa frase. Quando joga alguém escondido, os jogadores só sabem que é o mestre. */
export function resumoCombate(c: Combate, eu: string | undefined): { minha: boolean; texto: string } {
  const minha = minhaVez(c, eu);
  const vez = aJogar(c);
  return { minha, texto: minha ? 'É a tua vez' : vez ? `A vez de ${vez.nome}` : 'O mestre está a jogar' };
}

/** "18 de 24" quando se sabe, "Ferido" quando o mestre não mostra os números, null sem PV. */
export function textoVida(p: Combatente): string | null {
  if (typeof p.pvMaximo === 'number') return `${p.pvAtual ?? 0} de ${p.pvMaximo}`;
  return p.saude ? SAUDE[p.saude] : null;
}

export const limitarPv = (valor: number, maximo: number) => Math.max(0, Math.min(maximo, valor));

/** Número inteiro escrito num campo; null se estiver vazio ou não for um número. Aceita o sinal − do teclado. */
export function inteiro(texto: string): number | null {
  const t = texto.trim().replace('−', '-');
  return /^-?\d{1,4}$/.test(t) ? Number(t) : null;
}

const base = (nome: string) => nome.trim().replace(/\s+\d+$/, '').toLowerCase();

/** "Goblin" × 3 dá "Goblin 1", "Goblin 2", "Goblin 3"; se já houver, continua a contagem. */
export function nomesDeInimigos(nome: string, quantos: number, existentes: string[]): string[] {
  const limpo = nome.trim();
  const iguais = existentes.filter((e) => base(e) === base(limpo));
  if (quantos === 1 && !iguais.some((e) => e.toLowerCase() === limpo.toLowerCase())) return [limpo];
  const raiz = limpo.replace(/\s+\d+$/, '');
  const ultimo = Math.max(0, ...iguais.map((e) => Number(/\s(\d+)$/.exec(e)?.[1] ?? 1)));
  return Array.from({ length: quantos }, (_, i) => `${raiz} ${ultimo + i + 1}`);
}

export const fichasForaDoCombate = (c: Combate, fichas: Character[]) =>
  fichas.filter((f) => !c.combatentes.some((p) => p.characterId === f.id));

type Sorteio = (faces: number) => number;
const sortear: Sorteio = (n) => 1 + Math.floor(Math.random() * n);
export type PedidoIniciativa = { dado: number; bonus: Record<string, number> } | { valores: Record<string, number | null> };

const bonusDe = (f: Character, pericia: RegExp) => f.skills.find((s) => pericia.test(s.nome))?.bonus ?? 0;

/** Como cada sistema decide quem joga primeiro, dito ao mestre antes de lançar. */
const REGRA: Record<SistemaId, string> = {
  dnd5e: '1d20 + modificador de DES',
  pf2e: '1d20 + Perceção',
  t20: '1d20 + DES + Iniciativa',
  ordem: 'Agilidade em d20, fica o maior, + Iniciativa',
  coc7: 'Sem dados: joga primeiro quem tem mais DES',
  vtm5: '1d10 + DES + Raciocínio',
  proprio: '1d20',
};
export const regraIniciativa = (id: SistemaId) => REGRA[id];

/**
 * O pedido de iniciativa para todos. Com um dado e um bónus, lança o servidor. Na Ordem (vários d20) e em Cthulhu
 * (valor fixo) os valores vão feitos; os inimigos de Cthulhu ficam por preencher, porque a app não sabe a DES deles.
 */
export function pedidoIniciativa(id: SistemaId, combatentes: Combatente[], fichas: Character[], rnd: Sorteio = sortear): PedidoIniciativa {
  const fichaDe = (p: Combatente) => fichas.find((f) => f.id === p.characterId);
  if (id === 'coc7') return { valores: Object.fromEntries(combatentes.map((p) => [p.id, fichaDe(p)?.attributes.DES ?? p.iniciativa])) };
  if (id === 'ordem') {
    return { valores: Object.fromEntries(combatentes.map((p) => {
      const f = fichaDe(p);
      const agi = f ? f.attributes.AGI ?? 0 : 1;
      const dados = Array.from({ length: agi > 0 ? agi : 2 }, () => rnd(20));
      return [p.id, (agi > 0 ? Math.max(...dados) : Math.min(...dados)) + (f ? bonusDe(f, /^iniciativa$/i) : 0)];
    })) };
  }
  const bonus: Record<string, number> = {};
  for (const p of combatentes) {
    const f = fichaDe(p);
    if (!f) continue;
    const a = f.attributes;
    bonus[p.id] = id === 'dnd5e' ? modificador(a.DES ?? 10)
      : id === 'pf2e' ? (a.SAB ?? 0) + bonusDe(f, /^perce[pç]/i)
      : id === 't20' ? (a.DES ?? 0) + bonusDe(f, /^iniciativa$/i)
      : id === 'vtm5' ? (a.DES ?? 0) + (a.RAC ?? 0) : 0;
  }
  return { dado: id === 'vtm5' ? 10 : 20, bonus };
}

/** Iniciativa de quem entra a meio do combate sem valor escrito; em Cthulhu tem de ser o mestre a escrevê-la. */
export const iniciativaDeReforco = (id: SistemaId, rnd: Sorteio = sortear) => (id === 'coc7' ? undefined : rnd(id === 'vtm5' ? 10 : 20));

const COMUNS = ['Agarrado', 'Atordoado', 'Caído', 'Cego', 'Envenenado', 'Inconsciente', 'Paralisado'];
const CONDICOES: Record<SistemaId, string[]> = {
  dnd5e: ['Agarrado', 'Amedrontado', 'Atordoado', 'Caído', 'Cego', 'Contido', 'Enfeitiçado', 'Envenenado', 'Inconsciente', 'Paralisado', 'Concentração'],
  pf2e: ['Agarrado', 'Assustado', 'Atordoado', 'Caído', 'Cego', 'Desequilibrado', 'Enfraquecido', 'Enjoado', 'Lento', 'Moribundo'],
  t20: ['Abalado', 'Agarrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Desprevenido', 'Enjoado', 'Fraco', 'Lento', 'Sangrando'],
  ordem: ['Abalado', 'Agarrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Enlouquecendo', 'Morrendo', 'Sangrando'],
  coc7: ['Agarrado', 'Caído', 'Ferimento grave', 'Inconsciente', 'Moribundo', 'Surto de loucura'],
  vtm5: ['Agarrado', 'Caído', 'Debilitado', 'Empalado', 'Frenesi', 'Torpor'],
  proprio: COMUNS,
};

const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** As sugestões do sistema e, no fim, as que o mestre escreveu. */
export function condicoesPara(sistema: Sistema, atuais: string[]): string[] {
  const s = CONDICOES[sistema.id];
  return [...s, ...atuais.filter((a) => !s.some((x) => igual(x, a)))];
}
export const temCondicao = (atuais: string[], nome: string) => atuais.some((a) => igual(a, nome));
export const trocarCondicao = (atuais: string[], nome: string) =>
  temCondicao(atuais, nome) ? atuais.filter((a) => !igual(a, nome)) : [...atuais, nome];
