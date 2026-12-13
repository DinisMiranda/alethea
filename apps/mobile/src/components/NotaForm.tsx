import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { api, erroDe } from '@/lib/api';
import { keys, useApiMutation, useCampaigns, useSessions } from '@/lib/queries';
import type { Note } from '@/lib/types';
import { ordenarSessoes } from '@/lib/sessoes';
import { Button, ChipRow, Header, Rotulo, Screen, Text, TextField } from './ui';

/** N5 · Nova nota e N6 · Editar nota: campanha, título e apontamentos. */
export function NotaForm({ nota, campanhaInicial }: { nota?: Note; campanhaInicial?: string }) {
  const campanhas = useCampaigns();
  const [campanha, setCampanha] = useState(nota?.campaignId ?? campanhaInicial ?? 'pessoal');
  const [titulo, setTitulo] = useState(nota?.title ?? '');
  const [corpo, setCorpo] = useState(nota?.body ?? '');
  const [sessao, setSessao] = useState(nota?.sessionId ?? 'nenhuma');
  const campaignId = campanha === 'pessoal' ? null : campanha;
  const sessoes = useSessions(campaignId);
  const nomeCampanha = campanhas.data?.find((c) => c.id === nota?.campaignId)?.name;

  const guardar = useApiMutation(
    (b: { title: string; body: string; campaignId?: string; sessionId: string | null }) =>
      nota
        ? api<Note>(`/notes/${nota.id}`, { method: 'PATCH', json: { title: b.title, body: b.body, ...(nota.campaignId && b.sessionId !== (nota.sessionId ?? null) ? { sessionId: b.sessionId } : {}) } })
        : api<Note>('/notes', { method: 'POST', json: b }),
    [keys.notes],
  );
  const apagar = useApiMutation(() => api(`/notes/${nota?.id}`, { method: 'DELETE' }), [keys.notes]);

  const submeter = () => guardar.mutate(
    { title: titulo.trim(), body: corpo, campaignId: campaignId ?? undefined, sessionId: campaignId && sessao !== 'nenhuma' ? sessao : null },
    { onSuccess: () => (router.canGoBack() ? router.back() : router.replace('/notas')) },
  );

  return (
    <Screen divisor={false}>
      <Header title={nota ? 'Editar nota' : 'Nova nota'} back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.xs }}>
          <Rotulo>Campanha</Rotulo>
          {nota ? (
            // A campanha de uma nota não muda depois de criada.
            <Text variant="corpo/m">{nota.campaignId ? nomeCampanha ?? '…' : 'Pessoal'}</Text>
          ) : (
            <ChipRow value={campanha} onChange={(v) => { setCampanha(v); setSessao('nenhuma'); }}
              options={[{ value: 'pessoal', label: 'Pessoal' }, ...(campanhas.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
          )}
        </View>
        {campaignId && sessoes.data?.length ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Sessão</Rotulo>
            <ChipRow value={sessao} onChange={setSessao}
              options={[{ value: 'nenhuma', label: 'Nenhuma' }, ...ordenarSessoes(sessoes.data).map((s, i) => ({ value: s.id, label: /^sess[ãa]o\b/i.test(s.title) ? s.title : `Sessão ${i + 1} · ${s.title}` }))]} />
          </View>
        ) : null}
        <TextField label="Título" placeholder="Ex.: Resumo da sessão" value={titulo} onChangeText={setTitulo} maxLength={120}
          error={erroDe(guardar.error)} />
        <TextField label="Apontamentos" placeholder={'Escreve aqui o que aconteceu no jogo, pistas,\nnomes de personagens e ideias para a próxima sessão…'}
          value={corpo} onChangeText={setCorpo} multiline textAlignVertical="top" style={{ minHeight: 160, height: undefined, paddingTop: spacing.s, paddingBottom: spacing.s }} maxLength={20000} />
        <Button label="Guardar nota" size="m" disabled={!titulo.trim()} loading={guardar.isPending} onPress={submeter} />
        {nota ? (
          <Button label="Apagar nota" variant="perigo" size="m" loading={apagar.isPending}
            onPress={() => apagar.mutate(undefined, { onSuccess: () => router.replace('/notas') })} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
