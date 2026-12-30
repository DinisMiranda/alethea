import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { quando } from '@/lib/campanha';
import type { ProximaDaMesa } from '@/lib/home';
import { useTheme } from '@/theme';
import { Rotulo, Text } from './ui';

/** A próxima sessão de todas as mesas, no topo do Início: um toque leva à campanha certa. */
export function ProximaSessaoCard({ proxima: { campanha, sessao } }: { proxima: ProximaDaMesa }) {
  const { colors } = useTheme();
  const q = quando(sessao.scheduledAt);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Próxima sessão ${q.falta}, às ${q.hora}: ${campanha.name}, ${sessao.title}`} accessibilityHint="Abre a campanha"
      onPress={() => router.navigate(`/campanhas/${campanha.id}`)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.s, padding: spacing.m, borderRadius: radius.m, backgroundColor: colors.superficie.cartao, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Rotulo accessibilityRole="text">{`Próxima sessão · ${q.falta}`}</Rotulo>
        <Text variant="corpo/l" style={{ fontFamily: fonts.textoSemiBold }} numberOfLines={1}>{campanha.name}</Text>
        <Text variant="corpo/s" tone="secundario" numberOfLines={1}>{`${q.dia}, ${q.hora} · ${sessao.title}`}</Text>
      </View>
      <ChevronRight size={20} color={colors.icone.marca} />
    </Pressable>
  );
}
