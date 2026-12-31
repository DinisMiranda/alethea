import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, expirou, provarLigacao, semLigacao } from './api';
import { useAuth } from './auth';
import { ErroLancamento, lancarLocal } from './dados/local';
import { emLinha } from './ligacao';
import { aplicarPendentes, juntarLancamentos, mesmoRecurso } from './offline/fila';
import { enviarRecurso, guardarFicha, sincronizar } from './offline/sincronizar';
import { useOffline } from './offline/store';
import { queryClient } from './queryClient';
import type { Campaign, CampaignDetail, Character, Formula, HouseRule, Note, Notification, OpcoesTv, PersonalizacaoResposta, Preferences, Presenca, Profile, Registo, Roll, RollBody, Role, SessaoZero, Session, Tv } from './types';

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
  diario: (campaignId: string) => ['campaigns', 'diario', campaignId] as const,
  tvs: (campaignId: string) => ['tvs', campaignId] as const,
  rolls: ['rolls'] as const,
  formulas: ['formulas'] as const,
  me: ['me'] as const,
  notifications: ['notifications'] as const,
};

export const useCampaigns = (role?: Role) =>
  useQuery({ queryKey: keys.campaigns(role), queryFn: () => api<Campaign[]>(`/campaigns${role ? `?role=${role}` : ''}`) });

export const useCampaign = (id: string) =>
  useQuery({ queryKey: keys.campaign(id), queryFn: () => api<CampaignDetail>(`/campaigns/${id}`), enabled: !!id });

/** As fichas mostram sempre as alterações por enviar por cima do que veio do servidor. */
export const useCharacters = () => {
  const pendentes = useOffline((s) => s.pendentes);
  return useQuery({ queryKey: keys.characters, queryFn: () => api<Character[]>('/characters'), select: (l) => l.map((c) => aplicarPendentes(c, pendentes)) });
};

export const useCharacter = (id: string) => {
  const pendentes = useOffline((s) => s.pendentes);
  return useQuery({
    queryKey: keys.character(id), queryFn: () => api<Character>(`/characters/${id}`), enabled: !!id,
    select: (c) => aplicarPendentes(c, pendentes),
    // A lista já traz as minhas fichas completas: assim abrem sem ligação mesmo que nunca as tenha aberto.
    initialData: () => queryClient.getQueryData<Character[]>(keys.characters)?.find((c) => c.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(keys.characters)?.dataUpdatedAt,
  });
};

/** Mudar um recurso da ficha. Sem ligação fica no aparelho e segue quando ela voltar. */
export function useGuardarRecurso(characterId: string) {
  return useMutation({
    mutationFn: async ({ chave, atual }: { chave: string; atual: number }) => {
      const p = { characterId, chave, atual };
      const { pendentes, acrescentar } = useOffline.getState();
      // Com uma alteração deste recurso por enviar, esta vai para a fila também, para não ser ultrapassada.
      if (!emLinha() || pendentes.some((x) => mesmoRecurso(x, p))) {
        acrescentar(p);
        void sincronizar();
        return;
      }
      try {
        guardarFicha(await enviarRecurso(characterId, chave, atual));
        void queryClient.invalidateQueries({ queryKey: keys.characters });
      } catch (e) {
        if (!semLigacao(e)) throw e;
        acrescentar(p);
      }
    },
  });
}

/** Sessões de uma campanha (para ligar notas e, mais tarde, agendar e marcar presenças). */
export const useSessions = (campaignId?: string | null) =>
  useQuery({ queryKey: keys.sessions(campaignId ?? ''), queryFn: () => api<Session[]>(`/campaigns/${campaignId}/sessions`), enabled: !!campaignId });

/** Sessões de várias campanhas, pela mesma ordem; null enquanto faltar alguma. */
export const useSessionsDe = (ids: string[]) =>
  useQueries({
    queries: ids.map((id) => ({ queryKey: keys.sessions(id), queryFn: () => api<Session[]>(`/campaigns/${id}/sessions`) })),
    combine: (r) => (r.every((q) => q.data) ? r.map((q) => q.data!) : null),
  });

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

/** Diário: o resumo de cada sessão, as personagens do mestre e os lugares. Só o mestre escreve. */
export const useDiario = (campaignId: string) =>
  useQuery({ queryKey: keys.diario(campaignId), queryFn: () => api<Registo[]>(`/campaigns/${campaignId}/diario`), enabled: !!campaignId });

export const useGuardarResumo = (campaignId: string) =>
  useApiMutation(({ sessionId, resumo }: { sessionId: string; resumo: string }) =>
    api<Session>(`/sessions/${sessionId}`, { method: 'PATCH', json: { resumo } }), [keys.sessions(campaignId)]);

/** Sem id cria; com id edita (o tipo não muda). */
export const useGuardarRegisto = (campaignId: string) =>
  useApiMutation(({ id, tipo, ...b }: Pick<Registo, 'tipo' | 'nome' | 'descricao' | 'visivel'> & { id?: string }) =>
    (id
      ? api<Registo>(`/campaigns/${campaignId}/diario/${id}`, { method: 'PATCH', json: b })
      : api<Registo>(`/campaigns/${campaignId}/diario`, { method: 'POST', json: { tipo, ...b } })), [keys.diario(campaignId)]);

export const useApagarRegisto = (campaignId: string) =>
  useApiMutation((id: string) => api(`/campaigns/${campaignId}/diario/${id}`, { method: 'DELETE' }), [keys.diario(campaignId)]);

export const useMudarPassword = () =>
  useApiMutation((b: { atual: string; nova: string }) => api('/users/me/password', { method: 'POST', json: b }), []);

export const useEliminarConta = () => useApiMutation(() => api('/users/me', { method: 'DELETE' }), []);

/** TVs ligadas à mesa (só o mestre). */
export const useTvs = (campaignId: string | null) =>
  useQuery({ queryKey: keys.tvs(campaignId ?? ''), queryFn: () => api<Tv[]>(`/combates/tvs?campaignId=${campaignId}`), enabled: !!campaignId });

/** Aprovar a TV que mostra este código. */
export const useLigarTv = (campaignId: string) =>
  useApiMutation((b: { codigo: string; opcoes: OpcoesTv }) => api<Tv>('/combates/tvs/ligar', { method: 'POST', json: { ...b, campaignId } }), [keys.tvs(campaignId)]);

export const useMudarTv = (campaignId: string) =>
  useApiMutation(({ id, opcoes }: { id: string; opcoes: Partial<OpcoesTv> }) => api<Tv>(`/combates/tvs/${id}`, { method: 'PATCH', json: { opcoes } }), [keys.tvs(campaignId)]);

export const useDesligarTv = (campaignId: string) =>
  useApiMutation((id: string) => api(`/combates/tvs/${id}`, { method: 'DELETE' }), [keys.tvs(campaignId)]);

export const useNotes = () => useQuery({ queryKey: keys.notes, queryFn: () => api<Note[]>('/notes') });

export const useNote = (id: string) =>
  useQuery({
    queryKey: [...keys.notes, id], queryFn: () => api<Note>(`/notes/${id}`),
    initialData: () => queryClient.getQueryData<Note[]>(keys.notes)?.find((n) => n.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(keys.notes)?.dataUpdatedAt,
  });

/** Os últimos lançamentos: os do servidor e os que fiz sem ligação. */
export const useRolls = () => {
  const locais = useOffline((s) => s.lancamentos);
  const q = useQuery({ queryKey: keys.rolls, queryFn: () => api<Roll[]>('/dice/rolls?limit=20') });
  return { data: juntarLancamentos(q.data, locais), isError: q.isError, isLoading: q.isLoading };
};

export const useProfile = () => useQuery({ queryKey: keys.me, queryFn: () => api<Profile>('/users/me') });

/** Guardar o perfil (nome, preferências). As preferências juntam-se à superfície no servidor: subobjetos inteiros. */
export const useGuardarPerfil = () =>
  useApiMutation((b: { displayName?: string; preferences?: Preferences }) => api<Profile>('/users/me', { method: 'PATCH', json: b }), [keys.me]);

export const useNotifications = () =>
  useQuery({ queryKey: keys.notifications, queryFn: () => api<Notification[]>('/notifications'), refetchInterval: 30_000 });

export const useFormulas = () => useQuery({ queryKey: keys.formulas, queryFn: () => api<Formula[]>('/dice/formulas') });

export const useGuardarFormula = () =>
  useApiMutation((b: { name: string; versions: Record<string, string> }) => api<Formula>('/dice/formulas', { method: 'POST', json: b }), [keys.formulas]);

/** Lançamento no aparelho, com a ficha tal como se vê agora. Só quem lança o vê. */
function rolarLocal(body: RollBody): Roll {
  const { pendentes, juntarLancamento } = useOffline.getState();
  const id = body.characterId;
  const ficha = id
    ? queryClient.getQueryData<Character>(keys.character(id)) ?? queryClient.getQueryData<Character[]>(keys.characters)?.find((c) => c.id === id)
    : undefined;
  try {
    const r = lancarLocal(body, { ficha: ficha && aplicarPendentes(ficha, pendentes), username: useAuth.getState().user?.username ?? '' });
    juntarLancamento(r);
    return r;
  } catch (e) {
    throw e instanceof ErroLancamento ? new ApiError(400, e.message) : e;
  }
}

/** Lançar dados no serviço Dados (livre, fórmula ou a partir da ficha); sem ligação, no aparelho. */
export const useRolar = () =>
  useMutation({
    mutationFn: async (body: RollBody) => {
      if (!emLinha() && !(await provarLigacao(1500))) return rolarLocal(body);
      try {
        const r = await api<Roll>('/dice/rolls', { method: 'POST', json: body, limite: 6000 });
        void queryClient.invalidateQueries({ queryKey: keys.rolls });
        return r;
      } catch (e) {
        // Se o tempo acabou, o servidor pode já ter lançado: mostrar outro resultado seria enganar a mesa.
        if (!semLigacao(e) || expirou(e)) throw e;
        return rolarLocal(body);
      }
    },
  });

/** Mutação que, no fim, invalida as listas do serviço afetado. */
export function useApiMutation<TVars, TData = unknown>(fn: (v: TVars) => Promise<TData>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] }))),
  });
}
