import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { Campaign, CampaignDetail, Character, Note, Notification, Preferences, Profile, Roll, RollBody, Role, Session } from './types';

/** Hooks de dados. As chaves agrupam por serviço para invalidar tudo de uma vez depois de uma alteração. */
export const keys = {
  campaigns: (role?: Role) => ['campaigns', role ?? 'todas'] as const,
  campaign: (id: string) => ['campaigns', 'detail', id] as const,
  characters: ['characters'] as const,
  character: (id: string) => ['characters', id] as const,
  notes: ['notes'] as const,
  sessions: (campaignId: string) => ['campaigns', 'sessions', campaignId] as const,
  rolls: ['rolls'] as const,
  me: ['me'] as const,
  notifications: ['notifications'] as const,
};

export const useCampaigns = (role?: Role) =>
  useQuery({ queryKey: keys.campaigns(role), queryFn: () => api<Campaign[]>(`/campaigns${role ? `?role=${role}` : ''}`) });

export const useCampaign = (id: string) =>
  useQuery({ queryKey: keys.campaign(id), queryFn: () => api<CampaignDetail>(`/campaigns/${id}`), enabled: !!id });

export const useCharacters = () => useQuery({ queryKey: keys.characters, queryFn: () => api<Character[]>('/characters') });

export const useCharacter = (id: string) =>
  useQuery({ queryKey: keys.character(id), queryFn: () => api<Character>(`/characters/${id}`), enabled: !!id });

/** Sessões de uma campanha (para ligar notas e, mais tarde, agendar e marcar presenças). */
export const useSessions = (campaignId?: string | null) =>
  useQuery({ queryKey: keys.sessions(campaignId ?? ''), queryFn: () => api<Session[]>(`/campaigns/${campaignId}/sessions`), enabled: !!campaignId });

export const useNotes = () => useQuery({ queryKey: keys.notes, queryFn: () => api<Note[]>('/notes') });

export const useRolls = () => useQuery({ queryKey: keys.rolls, queryFn: () => api<Roll[]>('/dice/rolls?limit=20') });

export const useProfile = () => useQuery({ queryKey: keys.me, queryFn: () => api<Profile>('/users/me') });

/** Guardar o perfil (nome, preferências). As preferências juntam-se à superfície no servidor: subobjetos inteiros. */
export const useGuardarPerfil = () =>
  useApiMutation((b: { displayName?: string; preferences?: Preferences }) => api<Profile>('/users/me', { method: 'PATCH', json: b }), [keys.me]);

export const useNotifications = () =>
  useQuery({ queryKey: keys.notifications, queryFn: () => api<Notification[]>('/notifications'), refetchInterval: 30_000 });

/** Lançar dados no serviço Dados (livre, fórmula ou a partir da ficha). */
export const useRolar = () => useApiMutation((body: RollBody) => api<Roll>('/dice/rolls', { method: 'POST', json: body }), [keys.rolls]);

/** Mutação que, no fim, invalida as listas do serviço afetado. */
export function useApiMutation<TVars, TData = unknown>(fn: (v: TVars) => Promise<TData>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] }))),
  });
}
