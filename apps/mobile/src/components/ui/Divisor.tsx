import { View } from 'react-native';
import { contentWidth } from '@alethea/tokens';
import { useTheme } from '@/theme';

/** Divisor ornamental: linha fina com um losango ao centro. */
export function Divisor({ width = contentWidth }: { width?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width, height: 10, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.borda.subtil }} />
      <View style={{ width: 7, height: 7, backgroundColor: colors.superficie.marca, transform: [{ rotate: '45deg' }] }} />
    </View>
  );
}
