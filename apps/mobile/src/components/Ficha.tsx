import { Pressable, View } from 'react-native';
import { Heart, Sparkles, Brain } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import type { Resource } from '@/lib/types';
import { useTheme } from '@/theme';
import { Text } from './ui';

const ICONES = { pv: Heart, pe: Sparkles, san: Brain } as const;
export const NOME_RECURSO = { pv: 'Pontos de vida', pe: 'PE', san: 'SAN' } as const;
export type RecursoKey = keyof typeof NOME_RECURSO;

/** Barra de recurso da ficha (PV, PE, SAN): rótulo, valor atual / máximo e a barra dourada. */
export function BarraRecurso({ k, r, onPress }: { k: RecursoKey; r?: Resource; onPress?: () => void }) {
  const { colors } = useTheme();
  const Icon = ICONES[k];
  const atual = r?.atual ?? 0;
  const maximo = r?.maximo ?? 0;
  const pct = maximo ? Math.min(1, atual / maximo) : 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${NOME_RECURSO[k]}: ${atual} de ${maximo}. Toca para alterar.`} onPress={onPress}
      style={({ pressed }) => ({ flex: 1, gap: 3, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
        <Icon size={13} color={colors.icone.marca} />
        <Text variant="corpo/m" style={{ flex: 1 }} numberOfLines={1}>{NOME_RECURSO[k]}</Text>
        <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoMedium }}>{atual} / {maximo}</Text>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.superficie.campo, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.superficie.marca }} />
      </View>
    </Pressable>
  );
}

/** Cartão escuro com cantos de 22 que agrupa cada bloco da ficha. */
export function Cartao({ children, titulo }: { children: React.ReactNode; titulo?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.superficie.cartao, borderRadius: radius.l, padding: spacing.s, gap: spacing.xs }}>
      {titulo ? <Text variant="titulo/xs" style={{ fontFamily: fonts.goticaSemiBold, fontSize: 22 }}>{titulo}</Text> : null}
      {children}
    </View>
  );
}

export const fmtBonus = (n: number) => (n > 0 ? `+${n}` : `${n}`);
