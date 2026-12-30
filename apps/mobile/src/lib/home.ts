import { spacing } from '@alethea/tokens';
import { proximaSessao } from './campanha';
import type { Campaign, Note, Session } from './types';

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

export type ProximaDaMesa = { campanha: Campaign; sessao: Session };

/** A sessão mais próxima entre todas as campanhas por terminar. `sessoes` vem pela mesma ordem de `campanhas`. */
export function proximaDaMesa(campanhas: Campaign[] | undefined, sessoes: Session[][] | null, agora = new Date()): ProximaDaMesa | undefined {
  if (!campanhas || !sessoes) return undefined;
  return campanhas
    .flatMap((campanha, i) => {
      const sessao = campanha.status === 'terminada' ? undefined : proximaSessao(sessoes[i] ?? [], agora);
      return sessao ? [{ campanha, sessao }] : [];
    })
    .sort((a, b) => a.sessao.scheduledAt.localeCompare(b.sessao.scheduledAt))[0];
}

/** Número de avisos por ler (para o ponto no sino). */
export const porLer = (avisos: { readAt?: string | null }[] | undefined) => (avisos ?? []).filter((a) => !a.readAt).length;

/** Medidas da Home fora do telemóvel (os arcos e cartões do Drafts3 têm 289 e 284 de largura). */
export const HOME = { arcoMin: 240, arcoMax: 289, personagem: 120, maxPersonagens: 6, espaco: spacing.l } as const;

/**
 * Grelha da Home no iPad e no PC para uma coluna de `conteudo` px: quantos arcos cabem lado a lado (até 3),
 * a largura deles, quantas campanhas e personagens se mostram (o resto fica em "Ver todas").
 */
export function grelhaHome(conteudo: number, nCampanhas: number, nPersonagens: number) {
  const { arcoMin, arcoMax, personagem, maxPersonagens, espaco } = HOME;
  const colunas = Math.max(1, Math.min(3, Math.floor((conteudo + espaco) / (arcoMin + espaco))));
  const arco = Math.min(arcoMax, Math.floor((conteudo - espaco * (colunas - 1)) / colunas));
  const nota = Math.round(arco * (284 / 289));
  const campanhas = Math.min(nCampanhas, colunas === 3 ? 3 : colunas * 2);
  const cabem = Math.max(1, Math.floor((conteudo + espaco) / (personagem + espaco)));
  const personagens = Math.min(nPersonagens, cabem, maxPersonagens);
  return { colunas, arco, nota, campanhas, personagens };
}
