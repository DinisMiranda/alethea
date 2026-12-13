import type { Note } from './types';

/** A nota em destaque na Home: a mais recente que está ligada a uma sessão. */
export function notaDaUltimaSessao(notas: Note[] | undefined): Note | null {
  const deSessao = (notas ?? []).filter((n) => n.sessionId);
  if (!deSessao.length) return null;
  return deSessao.reduce((a, b) => (Date.parse(b.updatedAt) > Date.parse(a.updatedAt) ? b : a));
}

/** Número de avisos por ler (para o ponto no sino). */
export const porLer = (avisos: { readAt?: string | null }[] | undefined) => (avisos ?? []).filter((a) => !a.readAt).length;
