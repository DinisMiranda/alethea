import type { Acessibilidade, Notificacoes, Preferences } from './types';

export type NomeTema = 'claro' | 'escuro';

/** O tema que se vê: "automatico" segue o sistema; sem informação, escuro (o padrão da Alethea). */
export function temaEfetivo(pref: Preferences['tema'], sistema: 'light' | 'dark' | null | undefined): NomeTema {
  if (pref === 'claro' || pref === 'escuro') return pref;
  if (pref === 'automatico' && sistema) return sistema === 'light' ? 'claro' : 'escuro';
  return 'escuro';
}

/** Paragens do tamanho do texto (P12). */
export const ESCALAS = [1, 1.1, 1.2, 1.3] as const;

export function escalaValida(n: number | undefined): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 1;
  return ESCALAS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), ESCALAS[0] as number);
}

export const NOTIFICACOES_PADRAO: Notificacoes = { sessoes: true, lembreteAtivo: true, lembrete: '1h', convites: true };
export const ACESSIBILIDADE_PADRAO: Acessibilidade = { reduzirAnimacoes: false, negrito: false, vibrarDados: true };

export const juntarNotificacoes = (atual: Notificacoes | undefined, mudanca: Partial<Notificacoes>): Notificacoes =>
  ({ ...NOTIFICACOES_PADRAO, ...atual, ...mudanca });

export const juntarAcessibilidade = (atual: Acessibilidade | undefined, mudanca: Partial<Acessibilidade>): Acessibilidade =>
  ({ ...ACESSIBILIDADE_PADRAO, ...atual, ...mudanca });
