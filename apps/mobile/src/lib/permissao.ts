import { create } from 'zustand';
import { lerPermissao, pedirPermissao, type Permissao } from './notificacoesLocais';

/** Permissão para notificações. Só se pede quando faz sentido: ao confirmar presença, agendar ou ligar o lembrete. */
export const usePermissao = create<{ estado: Permissao | null; atualizar: () => Promise<void>; pedir: () => Promise<void> }>((set) => ({
  estado: null,
  atualizar: async () => set({ estado: await lerPermissao().catch(() => null) }),
  pedir: async () => set({ estado: await pedirPermissao().catch(() => null) }),
}));
