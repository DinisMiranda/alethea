import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Button, ChipRow, Header, IconButton, Rotulo, Screen, SearchBar, Text } from '@/components/ui';
import { useCampaigns, useNotes } from '@/lib/queries';
import type { Note } from '@/lib/types';
import { useTheme } from '@/theme';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const data = (iso: string) => { const d = new Date(iso); return `${d.getDate()} ${MESES[d.getMonth()]}`; };

/** Cartão de nota com moldura dupla, etiqueta da campanha e data. */
function NotaCard({ nota, campanha }: { nota: Note; campanha?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${nota.title}${campanha ? `, ${campanha}` : ''}`} onPress={() => router.push(`/notas/${nota.id}`)}
      style={({ pressed }) => ({ borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.m, padding: 3, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.m - 3, backgroundColor: colors.superficie.cartao, padding: spacing.s, gap: spacing.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ backgroundColor: colors.superficie.marca, borderRadius: radius.pill, paddingHorizontal: spacing.xs, paddingVertical: 2 }}>
            <Text variant="corpo/xs" tone="sobreMarca" style={{ fontFamily: fonts.textoMedium }}>{campanha ?? 'Pessoal'}</Text>
          </View>
          <Text variant="corpo/xs" tone="secundario">{data(nota.updatedAt)}</Text>
        </View>
        <Text variant="titulo/m" style={{ fontFamily: fonts.goticaSemiBold, fontSize: 26 }} numberOfLines={1}>{nota.title}</Text>
        {nota.body ? <Text variant="corpo/s" tone="secundario" numberOfLines={2}>{nota.body}</Text> : null}
        <View style={{ alignItems: 'flex-end' }}><ChevronRight size={16} color={colors.icone.marca} /></View>
      </View>
    </Pressable>
  );
}

/** N4 · Notas: pesquisa, filtro por campanha e cartões das notas. */
export default function Notas() {
  const { colors } = useTheme();
  const notas = useNotes();
  const campanhas = useCampaigns();
  const [procura, setProcura] = useState('');
  const [filtro, setFiltro] = useState('todas');

  const nomes = useMemo(() => Object.fromEntries((campanhas.data ?? []).map((c) => [c.id, c.name])), [campanhas.data]);
  const lista = useMemo(() => {
    const q = procura.trim().toLowerCase();
    return (notas.data ?? []).filter((n) =>
      (filtro === 'todas' || (filtro === 'pessoal' ? !n.campaignId : n.campaignId === filtro)) &&
      (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)));
  }, [notas.data, procura, filtro]);

  const total = notas.data?.length ?? 0;

  return (
    <Screen divisor={false}>
      <Header title="Notas" meta={`${total} ${total === 1 ? 'NOTA' : 'NOTAS'}`} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <SearchBar placeholder="Procurar uma nota…" value={procura} onChangeText={setProcura} />
        <IconButton Icon={Plus} label="Nova nota" onPress={() => router.push('/notas/nova')} />
      </View>
      <View style={{ marginTop: spacing.s }}>
        <ChipRow value={filtro} onChange={setFiltro}
          options={[{ value: 'todas', label: 'Todas' }, { value: 'pessoal', label: 'Pessoais' }, ...(campanhas.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
      </View>
      <Rotulo style={{ marginTop: spacing.l }}>As minhas notas</Rotulo>
      {notas.isLoading ? <ActivityIndicator color={colors.icone.marca} style={{ marginTop: spacing.l }} /> : null}
      <FlatList
        data={lista}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ gap: spacing.s, paddingTop: spacing.s, paddingBottom: spacing.xl }}
        ListEmptyComponent={notas.data ? (
          <View style={{ gap: spacing.m, marginTop: spacing.m }}>
            <Text variant="corpo/s" tone="secundario">{total === 0 ? 'Ainda não escreveste notas. Guarda aqui pistas, nomes e ideias.' : 'Nenhuma nota corresponde à pesquisa.'}</Text>
            {total === 0 ? <Button label="+ Nova nota" size="m" onPress={() => router.push('/notas/nova')} /> : null}
          </View>
        ) : notas.isError ? <Text variant="corpo/s" tone="secundario">Não foi possível carregar as notas.</Text> : undefined}
        renderItem={({ item }) => <NotaCard nota={item} campanha={item.campaignId ? nomes[item.campaignId] : undefined} />}
      />
    </Screen>
  );
}
