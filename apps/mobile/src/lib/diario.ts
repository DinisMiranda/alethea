import { ordenarSessoes } from './sessoes';
import type { Registo, Session } from './types';

export type SessaoDoDiario = { sessao: Session; numero: number; resumo: string };

/** Sessões que já começaram (ou que já têm resumo), da mais recente para a mais antiga, com o "Sessão N" do servidor. */
export function sessoesDoDiario(sessoes: Session[], agora = new Date()): SessaoDoDiario[] {
  return ordenarSessoes(sessoes)
    .map((sessao, i) => ({ sessao, numero: i + 1, resumo: (sessao.resumo ?? '').trim() }))
    .filter((s) => s.resumo || new Date(s.sessao.scheduledAt) <= agora)
    .reverse();
}

/** O último resumo escrito: o "no episódio anterior" da página da campanha. */
export const ultimoResumo = (sessoes: Session[], agora = new Date()) => sessoesDoDiario(sessoes, agora).find((s) => s.resumo);

export const registosDe = (lista: Registo[] | undefined, tipo: Registo['tipo']) => (lista ?? []).filter((r) => r.tipo === tipo);
