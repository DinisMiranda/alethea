import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';
import { estado } from '@/lib/estadoAcessivel';

type Variant = 'primario' | 'contorno' | 'perigo' | 'suave';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  /** l: 65 (ecrãs de entrada); m: 50 (botões dentro de listas e formulários, como no Figma). */
  size?: 'l' | 'm';
};

/**
 * Botão do DS2: Primário (só um por ecrã), Contorno (segunda ação), Perigo (ações sem volta)
 * e Suave (cancelar numa confirmação: fundo de campo; o texto é o principal, porque o dourado sobre o campo não chega a 4,5 de contraste).
 * Estados: normal, pressionado e desativado. Altura 65, sempre em pílula.
 */
export function Button({ label, variant = 'primario', size = 'l', loading, disabled, style, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const compact = size === 'm';
  const doubleBorder = variant === 'contorno' && !compact;

  return (
    <Pressable
      accessibilityRole="button"
      {...estado({ disabled: !!isDisabled, busy: !!loading })}
      disabled={isDisabled}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        const fundo =
          variant === 'primario' ? (state.pressed ? colors.botao.primario.pressionado : colors.botao.primario.fundo)
          : variant === 'perigo' ? (state.pressed ? colors.botao.perigo.pressionado : colors.botao.perigo.fundo)
          : variant === 'suave' ? colors.superficie.campo
          : 'transparent';
        return [
          {
            height: compact ? 50 : 65,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDisabled && variant !== 'contorno' ? colors.estado.desativado.fundo : fundo,
            borderWidth: variant === 'contorno' ? (compact ? 1 : 2) : 0,
            borderColor: colors.botao.secundario.contorno,
            opacity: (variant === 'contorno' || variant === 'suave') && state.pressed ? 0.7 : 1,
            paddingHorizontal: spacing.l,
          },
          base,
        ];
      }}
      {...rest}
    >
      {doubleBorder && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 4, bottom: 4, left: 4, right: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.botao.secundario.contorno }} />
      )}
      {loading ? (
        <ActivityIndicator color={colors.estado.desativado.texto} />
      ) : (
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.textoSemiBold,
            fontSize: compact ? 18 : 20,
            color: isDisabled ? colors.estado.desativado.texto
              : variant === 'primario' ? colors.botao.primario.texto
              : variant === 'perigo' ? colors.botao.perigo.texto
              : variant === 'suave' ? colors.texto.principal
              : compact ? colors.botao.secundario.texto : colors.texto.principal,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
