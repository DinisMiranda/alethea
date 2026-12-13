import { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Button, ChipRow, Grelha, Header, IconButton, Rotulo, Screen, SearchBar, Text } from '@/components/ui';
import { useCampaigns, useNotes } from '@/lib/queries';
import { NotaCard } from '@/components/NotaCard';
import { useTheme } from '@/theme';

/** N4 · Notas: pesquisa, filtro por campanha e cartões das notas. */
export default function Notas() {
  const { colors } = useTheme();
  const notas = useNotes();
  const campanhas = useCampaigns();
  const [procura, setProcura] = useState('');
  // Vindo da página da campanha (Ver todas as notas): já filtrado por essa campanha.
  const { campanha } = useLocalSearchParams<{ campanha?: string }>();
  const [filtro, setFiltro] = useState(campanha ?? 'todas');
  // Se a aba já estava aberta, segue o parâmetro novo (ajuste durante o render, sem efeito).
  const [ultimoParam, setUltimoParam] = useState(campanha);
  if (campanha !== ultimoParam) {
    setUltimoParam(campanha);
    if (campanha) setFiltro(campanha);
  }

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
      <Grelha
        colunas={{ compacto: 1, medio: 2, largo: 3 }}
        data={lista}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingTop: spacing.s, paddingBottom: spacing.xl }}
        ListEmptyComponent={notas.data ? (
          <View style={{ gap: spacing.m, marginTop: spacing.m }}>
            <Text variant="corpo/s" tone="secundario">{total === 0 ? 'Ainda não escreveste notas. Guarda aqui pistas, nomes e ideias.' : 'Nenhuma nota corresponde à pesquisa.'}</Text>
            {total === 0 ? <Button label="+ Nova nota" size="m" onPress={() => router.push('/notas/nova')} /> : null}
          </View>
        ) : notas.isError ? <Text variant="corpo/s" tone="secundario">Não foi possível carregar as notas.</Text> : undefined}
        renderItem={(item) => <NotaCard nota={item} campanha={item.campaignId ? nomes[item.campaignId] : undefined} linhas={3} />}
      />
    </Screen>
  );
}
