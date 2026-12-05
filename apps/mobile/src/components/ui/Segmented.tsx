import { Pressable, View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

type Option<T extends string> = { value: T; label: string };

/** Filtro em segmentos (Todas · Mestre · Jogador): o ativo fica com o fundo da marca. */
export function Segmented<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: spacing.xs }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
              backgroundColor: active ? colors.superficie.marca : colors.superficie.campo, opacity: pressed ? 0.8 : 1,
            })}>
            <Text variant="corpo/m" tone={active ? 'principal' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
