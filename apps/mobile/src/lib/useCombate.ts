import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, ApiError } from './api';
import { limitarPv, maisRecente } from './combate';
import { useAoVivo } from './combateAoVivo';
import { queryClient } from './queryClient';
import type { Combate, Combatente } from './types';

const chave = (campaignId: string) => ['combates', campaignId] as const;
const ler = (campaignId: string) => api<{ combate: Combate | null }>(`/combates?campaignId=${campaignId}`).then((r) => r.combate);

/** Guarda o combate que chegou (resposta ou WebSocket). Se os PV de uma ficha mudaram, as fichas em cache estão velhas. */
export function receberCombate(campaignId: string, novo: Combate | null) {
  const antes = queryClient.getQueryData<Combate | null>(chave(campaignId));
  const depois = maisRecente(antes, novo);
  queryClient.setQueryData(chave(campaignId), depois);
  const pv = new Map(antes?.combatentes.map((p) => [p.id, p.pvAtual]));
  if (depois?.combatentes.some((p) => p.characterId && pv.has(p.id) && pv.get(p.id) !== p.pvAtual)) {
    void queryClient.invalidateQueries({ queryKey: ['characters'] });
  }
}

/**
 * O combate aberto da campanha, ou null. As mudanças chegam pelo WebSocket; o pedido periódico cobre as falhas:
 * de 5 em 5 segundos sem ligação ao vivo, de 30 em 30 com ela (uma ligação morta pode demorar a dar sinal).
 */
export function useCombate(campaignId: string) {
  const ligado = useAoVivo((s) => s.ligado && s.campanha === campaignId);
  return useQuery({
    queryKey: chave(campaignId), enabled: !!campaignId, refetchInterval: ligado ? 30_000 : 5_000,
    queryFn: async () => {
      const novo = await ler(campaignId);
      return maisRecente(queryClient.getQueryData<Combate | null>(chave(campaignId)), novo);
    },
  });
}

/** Enquanto o ecrã está aberto, a app passa a seguir o combate desta campanha. */
export function useSeguirCombate(campaignId: string | undefined) {
  const seguir = useAoVivo((s) => s.seguir);
  useFocusEffect(useCallback(() => { if (campaignId) seguir(campaignId); }, [campaignId, seguir]));
}

/** Um pedido feito a partir do combate mais recente; null se já não há nada a fazer. */
type Pedido = (c: Combate) => { caminho: string; metodo?: string; corpo?: object } | null;
type Accao = {
  pedido: Pedido;
  /** Só para mudanças que se podem refazer sobre o combate novo (dano, condições). Passar a vez não: saltava alguém. */
  repetir?: boolean;
};

const comVersao = (c: Combate, p: NonNullable<ReturnType<Pedido>>) => {
  const url = `/combates/${c.id}${p.caminho}`;
  return p.metodo === 'DELETE'
    ? api<Combate>(`${url}?versao=${c.versao}`, { method: 'DELETE' })
    : api<Combate>(url, { method: p.metodo ?? 'POST', json: { versao: c.versao, ...p.corpo } });
};

/** Mudar o combate. Se alguém o mudou entretanto (409), lê-o outra vez e, quando dá, refaz o pedido. */
export function useMudarCombate(campaignId: string) {
  return useMutation({
    mutationFn: async ({ pedido, repetir = false }: Accao) => {
      for (let tentativa = 0; ; tentativa++) {
        const c = queryClient.getQueryData<Combate | null>(chave(campaignId));
        const p = c && pedido(c);
        if (!c || !p) return;
        try {
          receberCombate(campaignId, await comVersao(c, p));
          return;
        } catch (e) {
          if (!(e instanceof ApiError) || (e.status !== 409 && e.status !== 404)) throw e;
          receberCombate(campaignId, await ler(campaignId));
          const outraVersao = !!(e.details as { details?: { versao?: number } } | null)?.details?.versao;
          if (!repetir || !outraVersao || tentativa >= 2) throw e;
        }
      }
    },
  });
}

export const useAbrirCombate = (campaignId: string) =>
  useMutation({
    mutationFn: async (fichas: string[]) => {
      const c = await api<Combate>('/combates', { method: 'POST', json: { campaignId } });
      receberCombate(campaignId, c);
      if (!fichas.length) return;
      receberCombate(campaignId, await api<Combate>(`/combates/${c.id}/combatentes`, {
        method: 'POST', json: { versao: c.versao, combatentes: fichas.slice(0, 20).map((characterId) => ({ characterId })) },
      }));
    },
    // Já havia um combate aberto, ou as fichas falharam: mostra o que existe.
    onError: () => queryClient.invalidateQueries({ queryKey: chave(campaignId) }),
  });

/** Dano (negativo) ou cura (positivo): a conta faz-se sobre os PV mais recentes. */
export const mudarPv = (id: string, diferenca: number): Accao => ({
  repetir: true,
  pedido: (c) => {
    const p = c.combatentes.find((x) => x.id === id);
    if (typeof p?.pvMaximo !== 'number') return null;
    return { caminho: `/combatentes/${id}`, metodo: 'PATCH', corpo: { pvAtual: limitarPv((p.pvAtual ?? 0) + diferenca, p.pvMaximo) } };
  },
});

export const mudarCombatente = (id: string, mudar: (p: Combatente) => Partial<Pick<Combatente, 'condicoes' | 'visivel'>>): Accao => ({
  repetir: true,
  pedido: (c) => {
    const p = c.combatentes.find((x) => x.id === id);
    return p ? { caminho: `/combatentes/${id}`, metodo: 'PATCH', corpo: mudar(p) } : null;
  },
});
