import { api, ApiError } from '../api';
import { queryClient } from '../queryClient';
import type { Character } from '../types';
import { recusaDefinitiva } from './fila';
import { useOffline } from './store';

let aEnviar = false;

export const enviarRecurso = (characterId: string, chave: string, atual: number) =>
  api<Character>(`/characters/${characterId}/resources/${chave}`, { method: 'PUT', json: { atual }, limite: 4000 });

/** Põe na cache a ficha que o servidor devolveu, para o valor não saltar atrás até à próxima leitura. */
export function guardarFicha(c: Character) {
  queryClient.setQueryData<Character>(['characters', c.id], (a) => (a ? { ...a, ...c } : a));
  queryClient.setQueryData<Character[]>(['characters'], (l) => l?.map((x) => (x.id === c.id ? { ...x, ...c } : x)));
}

/** Envia, por ordem, o que ficou por enviar. Para na primeira falha de rede ou do servidor e tenta mais tarde. */
export async function sincronizar(): Promise<void> {
  if (aEnviar) return;
  aEnviar = true;
  const { dono } = useOffline.getState();
  let enviou = false;
  try {
    for (;;) {
      const { pendentes: [p], retirar, dono: atual } = useOffline.getState();
      if (!p || !dono || atual !== dono) break;
      try {
        const c = await enviarRecurso(p.characterId, p.chave, p.atual);
        // A conta pode ter mudado durante o pedido: nesse caso já não se mexe em nada.
        if (useOffline.getState().dono !== dono) break;
        guardarFicha(c);
        retirar(p.id);
        enviou = true;
      } catch (e) {
        if (!(e instanceof ApiError) || !recusaDefinitiva(e.status) || useOffline.getState().dono !== dono) break;
        retirar(p.id, true);
        enviou = true;
      }
    }
  } finally {
    aEnviar = false;
  }
  if (enviou) void queryClient.invalidateQueries({ queryKey: ['characters'] });
}
