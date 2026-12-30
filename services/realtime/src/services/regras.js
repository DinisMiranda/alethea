import { conflict, HttpError, notFound } from '../lib/errors.js';

export const LIMITE_COMBATENTES = 40;

/**
 * Regras do combate, sem base de dados nem HTTP. Cada função altera o combate que recebe;
 * `combatentes` está sempre pela ordem dos turnos e `turno` é o id de quem está a jogar.
 */

/** Maior iniciativa primeiro; quem não tem fica no fim. Em caso de empate mantém-se a ordem que já havia. */
export function ordenar(c) {
  c.combatentes = c.combatentes
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (b.p.iniciativa ?? -Infinity) - (a.p.iniciativa ?? -Infinity) || a.i - b.i)
    .map(({ p }) => p);
}

export function juntar(c, novos) {
  const fichas = new Set(c.combatentes.map((p) => p.characterId).filter(Boolean));
  for (const n of novos) {
    if (!n.characterId) continue;
    if (fichas.has(n.characterId)) throw conflict(`${n.nome} já está no combate.`);
    fichas.add(n.characterId);
  }
  if (c.combatentes.length + novos.length > LIMITE_COMBATENTES) throw new HttpError(400, `Um combate tem no máximo ${LIMITE_COMBATENTES} combatentes.`);
  c.combatentes.push(...novos);
  ordenar(c);
}

/** Se era a vez de quem sai, passa a ser a vez do seguinte. */
export function tirar(c, combatenteId) {
  const i = c.combatentes.findIndex((p) => p.id === combatenteId);
  if (i < 0) throw notFound('Combatente');
  c.combatentes.splice(i, 1);
  if (c.turno !== combatenteId) return;
  if (!c.combatentes.length) { c.turno = null; return; }
  if (i === c.combatentes.length) c.ronda += 1; // era o último: começa a ronda seguinte
  c.turno = c.combatentes[i % c.combatentes.length].id;
}

/** Valores escritos pelo mestre (null apaga). Quem não vem na lista fica como estava. */
export function escreverIniciativa(c, valores) {
  for (const [id, valor] of Object.entries(valores)) {
    const p = c.combatentes.find((x) => x.id === id);
    if (!p) throw notFound('Combatente');
    p.iniciativa = valor;
  }
  ordenar(c);
}

/** Lança 1d{dado} + bónus para todos. `aleatorio(n)` devolve um inteiro de 1 a n. */
export function lancarIniciativa(c, { dado, bonus = {} }, aleatorio) {
  for (const id of Object.keys(bonus)) if (!c.combatentes.some((p) => p.id === id)) throw notFound('Combatente');
  for (const p of c.combatentes) p.iniciativa = aleatorio(dado) + (bonus[p.id] ?? 0);
  ordenar(c);
}

/** Avançar num combate por começar dá início à ronda 1. */
export function passarTurno(c, direcao) {
  if (!c.combatentes.length) throw new HttpError(400, 'Junta combatentes antes de começar.');
  const atual = c.combatentes.findIndex((p) => p.id === c.turno);
  if (direcao === 'recuar') {
    if (atual < 0 || (atual === 0 && c.ronda <= 1)) throw new HttpError(400, 'O combate está no primeiro turno.');
    if (atual === 0) c.ronda -= 1;
    c.turno = c.combatentes.at(atual - 1).id;
    return;
  }
  if (c.estado === 'preparar') { c.estado = 'ativo'; c.ronda = 1; }
  else if (atual === c.combatentes.length - 1) c.ronda += 1;
  c.turno = c.combatentes[(atual + 1) % c.combatentes.length].id;
}

/** O que os jogadores sabem de um inimigo em vez dos PV exatos. */
export function saude({ pvAtual, pvMaximo }) {
  if (pvAtual === null || !pvMaximo) return null;
  if (pvAtual <= 0) return 'caido';
  if (pvAtual >= pvMaximo) return 'ileso';
  return pvAtual * 4 <= pvMaximo ? 'critico' : 'ferido';
}

/**
 * O jogador recebe o combate sem combatentes escondidos nem os PV exatos dos inimigos.
 * A TV vê o mesmo que um jogador sem personagem; o mestre pode deixá-la mostrar os PV dos inimigos.
 */
export function vistaPara(c, papel, userId, { vidaInimigos = false } = {}) {
  const { mestreId: _m, combatentes, ...resto } = c;
  const mestre = papel === 'mestre';
  const visiveis = combatentes.filter((p) => mestre || p.visivel || (userId && p.ownerId === userId));
  return {
    ...resto,
    papel,
    // Se for a vez de alguém escondido, o jogador não fica a saber que ele existe.
    turno: visiveis.some((p) => p.id === c.turno) ? c.turno : null,
    combatentes: visiveis.map(({ recurso: _r, ...p }) => {
      const { pvAtual, pvMaximo, ...publico } = p;
      return mestre || p.characterId || vidaInimigos ? { ...publico, pvAtual, pvMaximo, saude: saude(p) } : { ...publico, saude: saude(p) };
    }),
  };
}
