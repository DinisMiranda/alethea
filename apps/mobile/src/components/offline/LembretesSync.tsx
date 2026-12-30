import { useEffect } from 'react';
import { AppState } from 'react-native';
import { router, type Href } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { lembretesDe } from '@/lib/lembretes';
import { aoTocarLembrete, definirLembretes } from '@/lib/notificacoesLocais';
import { usePermissao } from '@/lib/permissao';
import { useCampaigns, useProfile, useSessionsDe } from '@/lib/queries';

/** Mantém os lembretes agendados no aparelho iguais às sessões e às preferências (RF14). */
export function LembretesSync() {
  const eu = useAuth((s) => s.user?.id);
  const { estado, atualizar } = usePermissao();
  const campanhas = useCampaigns().data;
  const perfil = useProfile().data;
  const sessoes = useSessionsDe(campanhas?.map((c) => c.id) ?? []);

  useEffect(() => {
    void atualizar();
    const s = AppState.addEventListener('change', (e) => { if (e === 'active') void atualizar(); });
    return () => s.remove();
  }, [atualizar]);

  useEffect(() => {
    // Enquanto falta alguma resposta não se mexe: os lembretes já agendados continuam a valer.
    if (estado !== 'sim' || !eu || !campanhas || !perfil || !sessoes) return;
    void definirLembretes(lembretesDe(campanhas.map((campanha, i) => ({ campanha, sessoes: sessoes[i] ?? [] })), eu, perfil.preferences?.notificacoes));
  }, [estado, eu, campanhas, perfil, sessoes]);

  useEffect(() => aoTocarLembrete((url) => router.navigate(url as Href)), []);

  return null;
}
