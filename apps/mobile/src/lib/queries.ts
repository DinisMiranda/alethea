import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { Campaign, CampaignDetail, Character, Formula, HouseRule, Note, Notification, PersonalizacaoResposta, Preferences, Presenca, Profile, Roll, RollBody, Role, SessaoZero, Session } from './types';

/** Hooks de dados. As chaves agrupam por serviço para invalidar tudo de uma vez depois de uma alteração. */
export const keys = {
  campaigns: (role?: Role) => ['campaigns', role ?? 'todas'] as const,
  campaign: (id: string) => ['campaigns', 'detail', id] as const,
  personalizacao: (id: string) => ['campaigns', 'personalizacao', id] as const,
  characters: ['characters'] as const,
  campaignCharacters: (campaignId: string) => ['characters', 'campanha', campaignId] as const,
  character: (id: string) => ['characters', id] as const,
  notes: ['notes'] as const,
  sessions: (campaignId: string) => ['campaigns', 'sessions', campaignId] as const,
  rolls: ['rolls'] as const,
  formulas: ['formulas'] as const,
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

/** Fichas de todos os membros de uma campanha (as dos outros vêm sem a história privada). */
export const useCampaignCharacters = (campaignId: string) =>
  useQuery({ queryKey: keys.campaignCharacters(campaignId), queryFn: () => api<Character[]>(`/characters?campaignId=${campaignId}`), enabled: !!campaignId });

/** Editar a campanha (só o mestre): nome, descrição, capa, estado, sessão zero, regras da casa. */
export const useEditarCampanha = (id: string) =>
  useApiMutation((b: { name?: string; description?: string; coverUrl?: string | null; sessaoZero?: SessaoZero; houseRules?: HouseRule[]; status?: Campaign['status'] }) =>
    api<Campaign>(`/campaigns/${id}`, { method: 'PATCH', json: b }), [keys.campaign(id), ['campaigns']]);

/** Eliminar a campanha (só o mestre). */
export const useEliminarCampanha = (id: string) =>
  useApiMutation(() => api(`/campaigns/${id}`, { method: 'DELETE' }), [['campaigns'], ['characters'], ['notes']]);

/** Tirar um jogador da campanha (só o mestre). */
export const useRemoverMembro = (id: string) =>
  useApiMutation((userId: string) => api(`/campaigns/${id}/members/${userId}`, { method: 'DELETE' }), [keys.campaign(id), keys.campaignCharacters(id), ['campaigns']]);

/** Personalização do sistema da campanha: todos os membros a leem; só se pede quando a campanha a tem. */
export const usePersonalizacao = (id: string, enabled = true) =>
  useQuery({ queryKey: keys.personalizacao(id), queryFn: () => api<PersonalizacaoResposta>(`/campaigns/${id}/personalizacao`), enabled: !!id && enabled });

export const useGuardarPersonalizacao = (id: string) =>
  useApiMutation((p: object) => api<PersonalizacaoResposta>(`/campaigns/${id}/personalizacao`, { method: 'PUT', json: p }), [keys.personalizacao(id), keys.campaign(id), ['campaigns']]);

export const useReporPersonalizacao = (id: string) =>
  useApiMutation(() => api(`/campaigns/${id}/personalizacao`, { method: 'DELETE' }), [keys.personalizacao(id), keys.campaign(id), ['campaigns']]);

export const useMarcarPresenca = (campaignId: string) =>
  useApiMutation(({ sessionId, status }: { sessionId: string; status: Presenca }) =>
    api(`/sessions/${sessionId}/attendance`, { method: 'PUT', json: { status } }), [keys.sessions(campaignId)]);

export const useAgendarSessao = (campaignId: string) =>
  useApiMutation((b: { title: string; scheduledAt: string }) =>
    api<Session>(`/campaigns/${campaignId}/sessions`, { method: 'POST', json: b }), [keys.sessions(campaignId)]);

export const useNotes = () => useQuery({ queryKey: keys.notes, queryFn: () => api<Note[]>('/notes') });

export const useRolls = () => useQuery({ queryKey: keys.rolls, queryFn: () => api<Roll[]>('/dice/rolls?limit=20') });

export const useProfile = () => useQuery({ queryKey: keys.me, queryFn: () => api<Profile>('/users/me') });

/** Guardar o perfil (nome, preferências). As preferências juntam-se à superfície no servidor: subobjetos inteiros. */
export const useGuardarPerfil = () =>
  useApiMutation((b: { displayName?: string; preferences?: Preferences }) => api<Profile>('/users/me', { method: 'PATCH', json: b }), [keys.me]);

export const useNotifications = () =>
  useQuery({ queryKey: keys.notifications, queryFn: () => api<Notification[]>('/notifications'), refetchInterval: 30_000 });

/** Lançar dados no serviço Dados (livre, fórmula ou a partir da ficha). */
export const useFormulas = () => useQuery({ queryKey: keys.formulas, queryFn: () => api<Formula[]>('/dice/formulas') });

export const useGuardarFormula = () =>
  useApiMutation((b: { name: string; versions: Record<string, string> }) => api<Formula>('/dice/formulas', { method: 'POST', json: b }), [keys.formulas]);

export const useRolar = () => useApiMutation((body: RollBody) => api<Roll>('/dice/rolls', { method: 'POST', json: body }), [keys.rolls]);

/** Mutação que, no fim, invalida as listas do serviço afetado. */
export function useApiMutation<TVars, TData = unknown>(fn: (v: TVars) => Promise<TData>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] }))),
  });
}
