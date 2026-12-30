import { create } from 'zustand';
import type { Roll } from '../types';
import { disco } from './disco';
import { juntarPendente, MAX_LANCAMENTOS, type Pendente } from './fila';

type Guardado = { pendentes: Pendente[]; lancamentos: Roll[] };
type Offline = Guardado & {
  dono: string | null;
  /** Alterações que o servidor recusou de vez, para avisar quem as fez. */
  recusadas: number;
  abrir: (userId: string) => Promise<void>;
  fechar: () => void;
  acrescentar: (p: Omit<Pendente, 'id'>) => void;
  retirar: (id: string, recusada?: boolean) => void;
  juntarLancamento: (r: Roll) => void;
  esquecerRecusadas: () => void;
};

const VAZIO: Guardado = { pendentes: [], lancamentos: [] };
const chave = (userId: string) => `alethea.offline.${userId}`;

/**
 * O que se fez sem ligação. Fica guardado por conta e sobrevive ao fim da sessão: se o token expirar
 * enquanto não há rede, as alterações seguem quando a mesma pessoa voltar a entrar.
 */
export const useOffline = create<Offline>((set, get) => {
  const mudar = (m: Partial<Offline>) => {
    set(m);
    const { dono, pendentes, lancamentos } = get();
    if (dono) void disco.guardar(chave(dono), { pendentes, lancamentos });
  };
  return {
    ...VAZIO,
    dono: null,
    recusadas: 0,
    abrir: async (userId) => {
      const g = await disco.ler<Guardado>(chave(userId));
      set({ ...VAZIO, ...g, dono: userId, recusadas: 0 });
    },
    fechar: () => set({ ...VAZIO, dono: null, recusadas: 0 }),
    acrescentar: (p) => mudar({ pendentes: juntarPendente(get().pendentes, { ...p, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }) }),
    retirar: (id, recusada = false) => mudar({ pendentes: get().pendentes.filter((p) => p.id !== id), recusadas: get().recusadas + (recusada ? 1 : 0) }),
    juntarLancamento: (r) => mudar({ lancamentos: [r, ...get().lancamentos].slice(0, MAX_LANCAMENTOS) }),
    esquecerRecusadas: () => set({ recusadas: 0 }),
  };
});
