import { Pressable, ScrollView, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';
import { estado } from '@/lib/estadoAcessivel';

/** Etiqueta em pílula: contorno da marca; quando ativa, fundo da marca. */
export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const pilula = (
    <View style={{ height: 30, paddingHorizontal: spacing.s, borderRadius: radius.pill, justifyContent: 'center',
      borderWidth: 1, borderColor: colors.borda.marca, backgroundColor: active ? colors.superficie.marca : 'transparent' }}>
      <Text variant="corpo/s" tone={active ? 'sobreMarca' : 'marca'} style={{ fontFamily: fonts.textoSemiBold }}>{label}</Text>
    </View>
  );
  if (!onPress) return pilula;
  // A pílula tem 30, mas a área de toque é mesmo de 44 (o hitSlop perde-se nas filas com scroll e na web).
  return (
    <Pressable accessibilityRole="button" {...estado({ premido: !!active })} onPress={onPress}
      style={({ pressed }) => ({ minWidth: 44, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
      {pilula}
    </Pressable>
  );
}

export function ChipRow<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <ScrollView horizontal accessibilityLabel={label} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }} style={{ flexGrow: 0 }}>
      {options.map((o) => <Chip key={o.value} label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />)}
    </ScrollView>
  );
}
