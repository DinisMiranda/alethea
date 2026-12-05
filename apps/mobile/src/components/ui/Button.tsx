import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { fonts, radius } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

type Variant = 'primario' | 'contorno' | 'perigo';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
};

/**
 * Botão do DS2: Primário (só um por ecrã), Contorno (segunda ação) e Perigo (ações sem volta).
 * Estados: normal, pressionado e desativado. Altura 65, sempre em pílula.
 */
export function Button({ label, variant = 'primario', loading, disabled, style, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        const fundo =
          variant === 'primario' ? (state.pressed ? colors.botao.primario.pressionado : colors.botao.primario.fundo)
          : variant === 'perigo' ? (state.pressed ? colors.botao.perigo.pressionado : colors.botao.perigo.fundo)
          : 'transparent';
        return [
          {
            height: 65,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDisabled && variant !== 'contorno' ? colors.estado.desativado.fundo : fundo,
            borderWidth: variant === 'contorno' ? 2 : 0,
            borderColor: colors.botao.secundario.contorno,
            opacity: variant === 'contorno' && state.pressed ? 0.7 : 1,
            padding: variant === 'contorno' ? 4 : 0,
          },
          base,
        ];
      }}
      {...rest}
    >
      {variant === 'contorno' && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 4, bottom: 4, left: 4, right: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.botao.secundario.contorno }} />
      )}
      {loading ? (
        <ActivityIndicator color={colors.botao.primario.texto} />
      ) : (
        <Text
          style={{
            fontFamily: fonts.textoSemiBold,
            fontSize: 20,
            color: isDisabled ? colors.estado.desativado.texto
              : variant === 'primario' ? colors.botao.primario.texto
              : variant === 'perigo' ? colors.botao.perigo.texto
              : colors.texto.principal,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
