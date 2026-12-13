import { View } from 'react-native';
import { radius } from '@alethea/tokens';
import { useTheme } from '@/theme';

/** Indicador de escolha única (sistemas, idioma). Vai no "right" de uma ListRow tocável com accessibilityState.selected. */
export function Radio({ selected }: { selected: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 18, height: 18, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center' }}>
      {selected ? <View style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.superficie.marca }} /> : null}
    </View>
  );
}
