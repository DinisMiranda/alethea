import type { Character, Roll } from '../types';

/** Lógica do modo offline (RNF06). Sem React nem rede, para os testes. */

/** Valor de um recurso da ficha (PV, sanidade…) mudado sem ligação e ainda por enviar. */
export type Pendente = { id: string; characterId: string; chave: string; atual: number };

export const mesmoRecurso = (a: Pick<Pendente, 'characterId' | 'chave'>, b: Pick<Pendente, 'characterId' | 'chave'>) =>
  a.characterId === b.characterId && a.chave === b.chave;

/** O servidor guarda o valor final e não a diferença: de cada recurso só interessa a última alteração. */
export const juntarPendente = (fila: Pendente[], p: Pendente): Pendente[] => [...fila.filter((x) => !mesmoRecurso(x, p)), p];

/** A ficha com as alterações por enviar por cima do que o servidor devolveu. */
export function aplicarPendentes(c: Character, fila: Pendente[]): Character {
  const resources = { ...c.resources };
  let mudou = false;
  for (const p of fila) {
    const r = p.characterId === c.id ? resources[p.chave] : undefined;
    if (!r) continue;
    resources[p.chave] = { ...r, atual: Math.max(0, Math.min(p.atual, r.maximo)) };
    mudou = true;
  }
  return mudou ? { ...c, resources } : c;
}

/** O servidor recusou de vez (ficha apagada, recurso que já não existe): repetir não adianta. */
export const recusaDefinitiva = (status: number) => status >= 400 && status < 500 && ![401, 408, 429].includes(status);

export const MAX_LANCAMENTOS = 20;

/** Histórico do servidor com os lançamentos feitos sem ligação, do mais recente para o mais antigo. */
export const juntarLancamentos = (servidor: Roll[] | undefined, locais: Roll[]): Roll[] | undefined =>
  locais.length ? [...(servidor ?? []), ...locais].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) : servidor;
