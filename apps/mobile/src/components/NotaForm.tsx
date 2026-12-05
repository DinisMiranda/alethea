import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { api, ApiError } from '@/lib/api';
import { keys, useApiMutation, useCampaigns } from '@/lib/queries';
import type { Note } from '@/lib/types';
import { Button, ChipRow, Header, Rotulo, Screen, TextField } from './ui';

/** N5 · Nova nota e N6 · Editar nota: campanha, título e apontamentos. */
export function NotaForm({ nota }: { nota?: Note }) {
  const campanhas = useCampaigns();
  const [campanha, setCampanha] = useState(nota?.campaignId ?? 'pessoal');
  const [titulo, setTitulo] = useState(nota?.title ?? '');
  const [corpo, setCorpo] = useState(nota?.body ?? '');

  const guardar = useApiMutation(
    (b: { title: string; body: string; campaignId?: string }) =>
      nota
        ? api<Note>(`/notes/${nota.id}`, { method: 'PATCH', json: { title: b.title, body: b.body } })
        : api<Note>('/notes', { method: 'POST', json: b }),
    [keys.notes],
  );
  const apagar = useApiMutation(() => api(`/notes/${nota?.id}`, { method: 'DELETE' }), [keys.notes]);

  const submeter = () => guardar.mutate(
    { title: titulo.trim(), body: corpo, campaignId: campanha === 'pessoal' ? undefined : campanha },
    { onSuccess: () => (router.canGoBack() ? router.back() : router.replace('/notas')) },
  );

  return (
    <Screen divisor={false}>
      <Header title={nota ? 'Editar nota' : 'Nova nota'} back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        {!nota ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Campanha</Rotulo>
            <ChipRow value={campanha} onChange={setCampanha}
              options={[{ value: 'pessoal', label: 'Pessoal' }, ...(campanhas.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
          </View>
        ) : null}
        <TextField label="Título" placeholder="Ex.: Resumo da sessão" value={titulo} onChangeText={setTitulo} maxLength={120}
          error={guardar.error instanceof ApiError ? guardar.error.message : undefined} />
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
