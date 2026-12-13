import { View } from 'react-native';
import { radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './ui';

/** Cartão escuro com cantos de 22 que agrupa cada bloco da ficha. Os recursos, atributos e perícias estão em components/ficha. */
export function Cartao({ children, titulo }: { children: React.ReactNode; titulo?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.superficie.cartao, borderRadius: radius.l, padding: spacing.s, gap: spacing.xs }}>
      {titulo ? <Text variant="nome/s">{titulo}</Text> : null}
      {children}
    </View>
  );
}
