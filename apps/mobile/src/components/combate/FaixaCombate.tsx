import { Pressable } from 'react-native';
import { router, usePathname } from 'expo-router';
import { ChevronRight, Swords } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useAuth } from '@/lib/auth';
import { resumoCombate } from '@/lib/combate';
import { useAoVivo } from '@/lib/combateAoVivo';
import { useCombate } from '@/lib/useCombate';
import { useTheme } from '@/theme';
import { Text } from '../ui/Text';

/** Faixa no topo dos ecrãs durante um combate: de quem é a vez, e um toque para voltar à mesa. Dourada quando é a tua. */
export function FaixaCombate() {
  const { colors } = useTheme();
  const eu = useAuth((s) => s.user?.id);
  const campanha = useAoVivo((s) => s.campanha);
  const caminho = usePathname();
  const { data: c } = useCombate(campanha ?? '');
  // Na mesa de combate já se vê; na página da campanha está o cartão, com a mesma informação.
  if (!campanha || c?.estado !== 'ativo' || caminho === '/campanhas/combate' || caminho === `/campanhas/${campanha}`) return null;
  const { minha, texto } = resumoCombate(c, eu);
  const tom = minha ? 'sobreMarca' : 'principal';
  const cor = minha ? colors.icone.sobreMarca : colors.icone.marca;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Combate, ronda ${c.ronda}. ${texto}`} accessibilityHint="Abre a mesa de combate" accessibilityLiveRegion="polite"
      onPress={() => router.navigate({ pathname: '/campanhas/combate', params: { id: campanha } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 44, paddingHorizontal: spacing.m,
        backgroundColor: minha ? colors.superficie.marca : colors.superficie.cartao, opacity: pressed ? 0.8 : 1 })}>
      <Swords size={16} color={cor} />
      <Text variant="corpo/s" tone={tom} numberOfLines={1} style={{ flexShrink: 1, fontFamily: fonts.textoSemiBold }}>{`Ronda ${c.ronda} · ${texto}`}</Text>
      <ChevronRight size={16} color={cor} />
    </Pressable>
  );
}
