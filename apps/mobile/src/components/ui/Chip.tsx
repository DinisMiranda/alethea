import { Pressable, ScrollView } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

/** Etiqueta em pílula: contorno da marca; quando ativa, fundo da marca. */
export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    // 30 de altura + 7 em cima e em baixo = área de toque de 44.
    <Pressable accessibilityRole={onPress ? 'button' : 'text'} accessibilityState={{ selected: !!active }} onPress={onPress} disabled={!onPress} hitSlop={{ top: 7, bottom: 7 }}
      style={({ pressed }) => ({
        height: 30, paddingHorizontal: spacing.s, borderRadius: radius.pill, justifyContent: 'center',
        borderWidth: 1, borderColor: colors.borda.marca, backgroundColor: active ? colors.superficie.marca : 'transparent', opacity: pressed ? 0.8 : 1,
      })}>
      <Text variant="corpo/s" tone={active ? 'sobreMarca' : 'marca'} style={{ fontFamily: fonts.textoSemiBold }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }} style={{ flexGrow: 0 }}>
      {options.map((o) => <Chip key={o.value} label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />)}
    </ScrollView>
  );
}
