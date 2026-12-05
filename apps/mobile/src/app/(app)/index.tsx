import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Divisor, LogoHorizontal, Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';

type CharacterSummary = { id: string; name: string };
type CampaignSummary = { id: string; name: string };

function Section<T extends { id: string; name: string }>({ title, items, empty, cardWidth, onPress }: {
  title: string; items?: T[]; empty: string; cardWidth: number; onPress: (item: T) => void;
}) {
  return (
    <View style={{ gap: spacing.l }}>
      <Text variant="titulo/l" align="center">{title}</Text>
      {items && items.length > 0 ? (
        <FlatList
          horizontal
          data={items}
          keyExtractor={(i) => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.m, paddingHorizontal: spacing.xs }}
          renderItem={({ item }) => <ArcCard title={item.name} width={cardWidth} onPress={() => onPress(item)} />}
        />
      ) : (
        <Text variant="corpo/s" tone="secundario" align="center">{empty}</Text>
      )}
    </View>
  );
}

/** HOME: personagens e campanhas do utilizador, em carrosséis de arcos. */
export default function Inicio() {
  const characters = useQuery({ queryKey: ['characters', 'mine'], queryFn: () => api<CharacterSummary[]>('/characters') });
  const campaigns = useQuery({ queryKey: ['campaigns', 'mine'], queryFn: () => api<CampaignSummary[]>('/campaigns') });

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: spacing.l }}>
        <LogoHorizontal height={28} />
      </View>
      <View style={{ marginTop: spacing.xl }}>
        <Section title="Personagens" items={characters.data} cardWidth={110}
          empty={characters.isError ? 'Não foi possível carregar as personagens.' : 'Ainda não tens personagens.'}
          onPress={(c) => router.navigate(`/personagens/${c.id}`)} />
      </View>
      <View style={{ alignItems: 'center', marginVertical: spacing.xl }}><Divisor /></View>
      <Section title="Campanhas" items={campaigns.data} cardWidth={220}
        empty={campaigns.isError ? 'Não foi possível carregar as campanhas.' : 'Ainda não estás em nenhuma campanha.'}
        onPress={(c) => router.navigate(`/campanhas/${c.id}`)} />
    </Screen>
  );
}
