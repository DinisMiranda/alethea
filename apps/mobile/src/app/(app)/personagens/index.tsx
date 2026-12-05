import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ListFilter, Plus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Button, ChipRow, Header, IconButton, Screen, SearchBar, Text } from '@/components/ui';
import { useCharacters } from '@/lib/queries';
import { useTheme } from '@/theme';

/** Personagens: grelha de arcos com pesquisa e filtro por sistema. */
export default function Personagens() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [procura, setProcura] = useState('');
  const [filtros, setFiltros] = useState(false);
  const [sistema, setSistema] = useState('todos');
  const { data, isLoading, isError, refetch } = useCharacters();

  const cardWidth = Math.floor((Math.min(width, 402) - spacing.margemLateral * 2 - spacing.m) / 2);
  const sistemas = useMemo(() => [...new Set((data ?? []).map((c) => c.system))], [data]);
  const lista = useMemo(() => {
    const q = procura.trim().toLowerCase();
    return (data ?? []).filter((c) => (sistema === 'todos' || c.system === sistema) && (!q || c.name.toLowerCase().includes(q)));
  }, [data, procura, sistema]);

  return (
    <Screen divisor={false}>
      <Header title="Personagens" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <SearchBar placeholder="Procurar personagem…" value={procura} onChangeText={setProcura} />
        <IconButton Icon={ListFilter} label="Filtrar por sistema" onPress={() => setFiltros((f) => !f)} />
        <IconButton Icon={Plus} label="Nova personagem" onPress={() => router.push('/personagens/nova')} />
      </View>
      {filtros && sistemas.length > 0 ? (
        <View style={{ marginTop: spacing.s }}>
          <ChipRow value={sistema} onChange={setSistema} options={[{ value: 'todos', label: 'Todos' }, ...sistemas.map((s) => ({ value: s, label: s }))]} />
        </View>
      ) : null}

      {isLoading ? <ActivityIndicator color={colors.icone.marca} style={{ marginTop: spacing.xl }} /> : null}
      {isError ? (
        <View style={{ marginTop: spacing.xl, gap: spacing.s }}>
          <Text tone="secundario">Não foi possível carregar as personagens.</Text>
          <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => refetch()} />
        </View>
      ) : null}
      {data && lista.length === 0 ? (
        <View style={{ marginTop: spacing.xl, gap: spacing.m }}>
          <Text tone="secundario" align="center">{data.length === 0 ? 'Ainda não tens personagens. Cria a primeira!' : 'Nenhuma personagem com esse nome.'}</Text>
          {data.length === 0 ? <Button label="+ Nova personagem" size="m" onPress={() => router.push('/personagens/nova')} /> : null}
        </View>
      ) : null}

      <FlatList
        data={lista}
        keyExtractor={(c) => c.id}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        contentContainerStyle={{ gap: spacing.l, paddingTop: spacing.l, paddingBottom: spacing.xl }}
        renderItem={({ item }) => (
          <ArcCard star title={item.name} caption={item.system} imageUrl={item.avatarUrl} width={cardWidth} onPress={() => router.push(`/personagens/${item.id}`)} />
        )}
      />
    </Screen>
  );
}
