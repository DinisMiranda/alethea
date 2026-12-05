import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  metaTone?: 'marca' | 'secundario';
  chevron?: boolean;
  right?: ReactNode;
  onPress?: () => void;
};

/** Linha de lista do DS2: título, linha de apoio, estado à direita e divisor subtil por baixo. */
export function ListRow({ title, subtitle, meta, metaTone = 'marca', chevron, right, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({
        minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xxs, paddingVertical: spacing.xs,
        borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="corpo/m" numberOfLines={1}>{title}</Text>
        {subtitle ? <Text variant="corpo/s" tone="secundario" numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {meta ? (
        <Text variant="corpo/s" tone={metaTone} style={{ fontFamily: metaTone === 'marca' ? fonts.textoSemiBold : fonts.textoLight, fontStyle: metaTone === 'marca' ? 'normal' : 'italic' }}>{meta}</Text>
      ) : null}
      {right}
      {chevron ? <ChevronRight size={20} color={colors.icone.principal} /> : null}
    </Pressable>
  );
}
