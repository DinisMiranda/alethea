import type { Note } from './types';

/**
 * A nota de cada campanha para o cartão por baixo do arco na Home: a de sessão mais recente; se a campanha
 * ainda não tiver notas de sessão (por exemplo, sem sessões agendadas), a nota mais recente da campanha.
 */
export function notasPorCampanha(notas: Note[] | undefined): Map<string, Note> {
  const m = new Map<string, Note>();
  const melhor = (a: Note, b: Note) => {
    if (!!a.sessionId !== !!b.sessionId) return a.sessionId ? a : b;
    return Date.parse(b.updatedAt) > Date.parse(a.updatedAt) ? b : a;
  };
  for (const n of notas ?? []) {
    if (!n.campaignId) continue;
    const atual = m.get(n.campaignId);
    m.set(n.campaignId, atual ? melhor(atual, n) : n);
  }
  return m;
}

/** Número de avisos por ler (para o ponto no sino). */
export const porLer = (avisos: { readAt?: string | null }[] | undefined) => (avisos ?? []).filter((a) => !a.readAt).length;
