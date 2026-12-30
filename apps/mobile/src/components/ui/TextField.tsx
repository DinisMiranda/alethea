import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { CircleAlert, Eye, EyeOff } from 'lucide-react-native';
import { radius, spacing, touchTarget, typography } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

export type TextFieldProps = TextInputProps & { label: string; error?: string };

/** "Caixa com Label" do DS2: rótulo por cima, fundo de campo e borda no foco. As palavras-passe têm botão para mostrar. */
export function TextField({ label, error, style, onFocus, onBlur, secureTextEntry, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [visivel, setVisivel] = useState(false);
  const Olho = visivel ? EyeOff : Eye;
  const borderColor = error ? colors.texto.perigo : focused ? colors.borda.foco : 'transparent';

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="corpo/s">{label}</Text>
      <View>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        secureTextEntry={secureTextEntry && !visivel}
        placeholderTextColor={colors.texto.secundario}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          {
            height: 51,
            borderRadius: radius.m,
            backgroundColor: colors.superficie.campo,
            paddingLeft: spacing.m,
            paddingRight: secureTextEntry ? touchTarget + spacing.xs : spacing.m,
            color: colors.texto.principal,
            ...typography.campo,
            borderWidth: 1.5,
            borderColor,
          },
          style,
        ]}
        {...rest}
      />
      {secureTextEntry ? (
        <Pressable accessibilityRole="button" accessibilityLabel={visivel ? 'Esconder a palavra-passe' : 'Mostrar a palavra-passe'} onPress={() => setVisivel((x) => !x)}
          style={{ position: 'absolute', right: spacing.xxs, top: 0, bottom: 0, width: touchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Olho size={20} color={colors.icone.secundario} />
        </Pressable>
      ) : null}
      </View>
      {error ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }} accessibilityLiveRegion="polite">
          <CircleAlert size={14} color={colors.texto.perigo} />
          <Text variant="corpo/s" tone="perigo" style={{ flex: 1 }}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
