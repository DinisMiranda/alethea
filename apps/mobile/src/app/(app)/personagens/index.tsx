import { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { ListFilter, Plus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Button, ChipRow, Grelha, Header, IconButton, Screen, SearchBar, Text } from '@/components/ui';
import { LARGURA, LARGURA_RAIL } from '@/lib/layout';
import { useLayout } from '@/lib/useLayout';
import { useCharacters } from '@/lib/queries';
import { useTheme } from '@/theme';

/** Personagens: grelha de arcos com pesquisa e filtro por sistema. */
export default function Personagens() {
  const { colors } = useTheme();
  const { width, rail, escolher } = useLayout();
  const colunas = { compacto: 2, medio: 3, largo: 4 };
  const [procura, setProcura] = useState('');
  const [filtros, setFiltros] = useState(false);
  const [sistema, setSistema] = useState('todos');
  const { data, isLoading, isError, refetch } = useCharacters();

  // Largura do arco a partir da coluna de conteúdo (sem a barra lateral) e do número de colunas.
  const n = escolher(colunas);
  const conteudo = Math.min(width - (rail ? LARGURA_RAIL : 0) - spacing.margemLateral * 2, LARGURA.lista);
  const cardWidth = Math.min(180, Math.floor((conteudo - spacing.m * (n - 1)) / n));
  const sistemas = useMemo(() => [...new Set((data ?? []).map((c) => c.system))], [data]);
  const lista = useMemo(() => {
    const q = procura.trim().toLowerCase();
    return (data ?? []).filter((c) => (sistema === 'todos' || c.system === sistema) && (!q || c.name.toLowerCase().includes(q)));
  }, [data, procura, sistema]);

  return (
    <Screen divisor={false}>
      <Header title="Personagens" align="centro" />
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
      {isError && !data ? (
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

      <Grelha
        colunas={colunas}
        gap={spacing.m}
        data={lista}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingTop: spacing.l, paddingBottom: spacing.xl }}
        renderItem={(item) => (
          <View style={{ alignItems: 'center' }}>
            <ArcCard star title={item.name} caption={item.system} imageUrl={item.avatarUrl} width={cardWidth} onPress={() => router.push(`/personagens/${item.id}`)} />
          </View>
        )}
      />
    </Screen>
  );
}
