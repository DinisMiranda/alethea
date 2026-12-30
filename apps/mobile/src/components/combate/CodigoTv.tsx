import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { radius, spacing } from '@alethea/tokens';
import { Text } from '@/components/ui';
import { limparCodigo } from '@/lib/tv';
import { useTheme } from '@/theme';

/** Quatro caixas para o código da TV. É um só campo por cima delas: o teclado, o colar e o leitor de ecrã funcionam como num campo normal. */
export function CodigoTv({ value, onChange, erro }: { value: string; onChange: (v: string) => void; erro?: string }) {
  const { colors } = useTheme();
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="corpo/s">Introduz o código mostrado na TV</Text>
      <View>
        <View style={{ flexDirection: 'row', gap: spacing.xs }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length: 4 }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 56, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.superficie.campo,
              borderWidth: 1.5, borderColor: erro ? colors.texto.perigo : foco && i === Math.min(value.length, 3) ? colors.borda.foco : 'transparent' }}>
              <Text variant="nome/m">{value[i] ?? ''}</Text>
            </View>
          ))}
        </View>
        <TextInput accessibilityLabel="Código mostrado na TV, 4 algarismos" accessibilityHint={erro} value={value} onChangeText={(t) => onChange(limparCodigo(t))}
          keyboardType="number-pad" inputMode="numeric" autoComplete="off" maxLength={8} caretHidden onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0 }} />
      </View>
      {erro ? <Text variant="corpo/s" tone="perigo" accessibilityLiveRegion="polite">{erro}</Text> : null}
    </View>
  );
}
