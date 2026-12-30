import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { estado } from '@/lib/estadoAcessivel';

const LARGURA = 46;
const ALTURA = 26;
const BOTAO = 20;

type Props = {
  value: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  /** Dentro de uma linha que já é o switch: só desenha o estado, sem toque nem foco próprios. */
  decorativo?: boolean;
};

/**
 * Interruptor do Drafts3: trilho dourado quando ligado, cinzento quando desligado.
 * Sozinho, tem área de 44 e é o switch. Dentro de uma ListRow com role switch, usar `decorativo`.
 */
export function Interruptor({ value, onChange, label, disabled, decorativo }: Props) {
  const { colors, reduzirMovimento: reduzir } = useTheme();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = reduzir ? (value ? 1 : 0) : withTiming(value ? 1 : 0, { duration: duration.rapida });
  }, [value, reduzir, x]);
  const bola = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (LARGURA - BOTAO - 6) }] }));

  const trilho = (
    <View style={{ width: LARGURA, height: ALTURA, borderRadius: ALTURA / 2, padding: value ? 3 : 2, borderWidth: value ? 0 : 1, borderColor: colors.texto.secundario, backgroundColor: value ? colors.superficie.marca : colors.superficie.campo }}>
      <Animated.View style={[{ width: BOTAO, height: BOTAO, borderRadius: BOTAO / 2, backgroundColor: value ? colors.superficie.fundo : colors.texto.secundario }, bola]} />
    </View>
  );
  if (decorativo) {
    return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none" style={{ opacity: disabled ? 0.5 : 1 }}>{trilho}</View>;
  }
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} {...estado({ checked: value, disabled: !!disabled })}
      disabled={disabled} onPress={() => onChange?.(!value)} hitSlop={9}
      style={{ opacity: disabled ? 0.5 : 1, minHeight: 44, justifyContent: 'center' }}>
      {trilho}
    </Pressable>
  );
}
