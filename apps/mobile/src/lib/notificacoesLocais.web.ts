import type { Lembrete } from './lembretes';

/** Na web não há notificações agendadas: os lembretes são só do telemóvel e do iPad. */
export type Permissao = 'sim' | 'nao' | 'por-pedir' | 'indisponivel';
export const lerPermissao = async (): Promise<Permissao> => 'indisponivel';
export const pedirPermissao = lerPermissao;
export const definirLembretes = async (_: Lembrete[]): Promise<unknown> => undefined;
export const aoTocarLembrete = (_: (url: string) => void) => () => {};
