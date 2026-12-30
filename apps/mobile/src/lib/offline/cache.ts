import { dehydrate, hydrate, type DehydratedState } from '@tanstack/react-query';
import { queryClient } from '../queryClient';
import { disco } from './disco';

/** Cópia no aparelho das respostas da API já vistas, para a app abrir sem ligação. Uma por conta; apaga-se ao terminar sessão. */
const VERSAO = 1;
const ESPERA = 1500;
const chave = (userId: string) => `alethea.cache.${userId}`;

let dono: string | null = null;
let espera: ReturnType<typeof setTimeout> | null = null;

function guardar() {
  espera = null;
  if (!dono) return;
  const estado = dehydrate(queryClient, { shouldDehydrateQuery: (q) => q.state.data !== undefined, shouldDehydrateMutation: () => false });
  // Uma atualização que falhou sem rede não estraga os dados que já lá estavam.
  for (const q of estado.queries) q.state = { ...q.state, status: 'success', error: null, fetchStatus: 'idle' };
  void disco.guardar(chave(dono), { versao: VERSAO, estado });
}

queryClient.getQueryCache().subscribe((e) => {
  if (e.type === 'updated' && e.action.type === 'success' && dono) espera ??= setTimeout(guardar, ESPERA);
});

export async function abrirCache(userId: string) {
  const c = await disco.ler<{ versao: number; estado: DehydratedState }>(chave(userId));
  if (c?.versao === VERSAO) hydrate(queryClient, c.estado);
  dono = userId;
}

export function apagarCache() {
  if (espera) clearTimeout(espera);
  espera = null;
  if (dono) void disco.apagar(chave(dono));
  dono = null;
  queryClient.clear();
}
