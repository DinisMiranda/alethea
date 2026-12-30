import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Swords } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Rotulo, Text } from '@/components/ui';
import { resumoCombate } from '@/lib/combate';
import { useAuth } from '@/lib/auth';
import { useCombate } from '@/lib/useCombate';
import { useTheme } from '@/theme';

/** Porta de entrada do combate na página da campanha: o que está a decorrer ou, para o mestre, preparar um. */
export function CombateCartao({ campaignId, mestre }: { campaignId: string; mestre: boolean }) {
  const { colors } = useTheme();
  const eu = useAuth((s) => s.user?.id);
  const { data: c } = useCombate(campaignId);
  if (c === undefined || (!c && !mestre)) return null;
  const [titulo, texto] = !c ? ['Combate', 'Preparar um combate']
    : c.estado === 'preparar' ? ['Combate', mestre ? 'Continuar a preparar' : 'O mestre está a preparar um combate']
    : [`Combate · Ronda ${c.ronda}`, resumoCombate(c, eu).texto];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${titulo}. ${texto}`} accessibilityHint="Abre a mesa de combate"
      onPress={() => router.push({ pathname: '/campanhas/combate', params: { id: campaignId } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.s, minHeight: 64, padding: spacing.m, borderRadius: radius.m,
        borderWidth: 1.5, borderColor: c ? colors.borda.marca : 'transparent', backgroundColor: colors.superficie.cartao, opacity: pressed ? 0.8 : 1 })}>
      <Swords size={22} color={colors.icone.marca} />
      <View style={{ flex: 1, gap: 2 }}>
        <Rotulo accessibilityRole="text">{titulo}</Rotulo>
        <Text variant="corpo/m" style={{ fontFamily: fonts.textoSemiBold }} numberOfLines={1}>{texto}</Text>
      </View>
      <ChevronRight size={20} color={colors.icone.marca} />
    </Pressable>
  );
}
