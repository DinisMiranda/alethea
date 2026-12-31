import type { Combate, Combatente } from './types';

/** Resumo automático do combate (RF18): um rascunho que o mestre pode corrigir antes de o pôr no diário. */

const LIMITE = 5000; // o do serviço Campanhas

const lista = (itens: string[]) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`);
const caiu = (p: Combatente) => p.saude === 'caido' || (typeof p.pvMaximo === 'number' && p.pvAtual === 0);

/** "Goblin 1", "Goblin 2" e "Ogre" dão "2 × Goblin e Ogre". */
function agrupar(ps: Combatente[]): string {
  const grupos = new Map<string, { nome: string; n: number }>();
  for (const p of ps) {
    const nome = p.nome.trim().replace(/\s+\d+$/, '');
    const g = grupos.get(nome.toLowerCase());
    if (g) g.n++;
    else grupos.set(nome.toLowerCase(), { nome, n: 1 });
  }
  return lista([...grupos.values()].map((g) => (g.n > 1 ? `${g.n} × ${g.nome}` : g.nome)));
}

/** Toda a mesa lê o diário: quem ainda está escondido não entra. Um combate que não chegou a começar não dá resumo. */
export function resumirCombate(c: Combate): string | null {
  if (c.ronda < 1 || c.estado === 'preparar') return null;
  const vistos = c.combatentes.filter((p) => p.visivel || p.characterId);
  const inimigos = vistos.filter((p) => !p.characterId);
  const grupo = vistos.filter((p) => p.characterId);
  if (!inimigos.length && !grupo.length) return null;

  const derrotados = inimigos.filter(caiu);
  const frases = [
    `Combate de ${c.ronda} ${c.ronda === 1 ? 'ronda' : 'rondas'}${inimigos.length ? ` contra ${agrupar(inimigos)}` : ''}.`,
    !derrotados.length ? null
      : derrotados.length === inimigos.length ? 'Os inimigos caíram todos.'
      : `${derrotados.length === 1 ? 'Caiu' : 'Caíram'} ${agrupar(derrotados)}.`,
  ];
  const comPv = grupo.filter((p) => !caiu(p) && typeof p.pvMaximo === 'number');
  if (comPv.length) frases.push(`No fim: ${lista(comPv.map((p) => `${p.nome} com ${p.pvAtual ?? 0} de ${p.pvMaximo} PV`))}.`);
  const caidos = grupo.filter(caiu);
  if (caidos.length) frases.push(`${lista(caidos.map((p) => p.nome))} ${caidos.length === 1 ? 'caiu' : 'caíram'}.`);
  return frases.filter(Boolean).join(' ');
}

/** Junta ao que já estava escrito, sem o apagar. Null se não couber. */
export function juntarAoResumo(antes: string, novo: string): string | null {
  const tudo = [antes.trim(), novo.trim()].filter(Boolean).join('\n\n');
  return tudo.length > LIMITE ? null : tudo;
}
