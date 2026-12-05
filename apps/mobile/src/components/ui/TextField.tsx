import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { CircleAlert } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

export type TextFieldProps = TextInputProps & { label: string; error?: string };

/** "Caixa com Label" do DS2: rótulo pequeno por cima, fundo de campo e borda no foco. */
export function TextField({ label, error, style, onFocus, onBlur, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.texto.perigo : focused ? colors.borda.foco : 'transparent';

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="corpo/xs">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.texto.secundario}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          {
            height: 51,
            borderRadius: radius.m,
            backgroundColor: colors.superficie.campo,
            paddingHorizontal: spacing.m,
            color: colors.texto.principal,
            fontFamily: fonts.texto,
            fontSize: 16,
            borderWidth: 1.5,
            borderColor,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }} accessibilityLiveRegion="polite">
          <CircleAlert size={14} color={colors.texto.perigo} />
          <Text variant="corpo/xs" tone="perigo">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
