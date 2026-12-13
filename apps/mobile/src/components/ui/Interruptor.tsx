import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration } from '@alethea/tokens';
import { useTheme } from '@/theme';

const LARGURA = 46;
const ALTURA = 26;
const BOTAO = 20;

type Props = { value: boolean; onChange?: (v: boolean) => void; label: string; disabled?: boolean };

/**
 * Interruptor do Drafts3: trilho dourado quando ligado, cinzento quando desligado.
 * Dentro de uma ListRow, a linha inteira deve ser tocável; aqui o próprio interruptor tem área de 44.
 */
export function Interruptor({ value, onChange, label, disabled }: Props) {
  const { colors } = useTheme();
  const reduzir = useReducedMotion();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = reduzir ? (value ? 1 : 0) : withTiming(value ? 1 : 0, { duration: duration.rapida });
  }, [value, reduzir, x]);
  const bola = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (LARGURA - BOTAO - 6) }] }));

  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled} onPress={() => onChange?.(!value)} hitSlop={9}
      style={{ opacity: disabled ? 0.5 : 1, minHeight: 44, justifyContent: 'center' }}>
      <View style={{ width: LARGURA, height: ALTURA, borderRadius: ALTURA / 2, padding: 3, backgroundColor: value ? colors.superficie.marca : colors.superficie.campo }}>
        <Animated.View style={[{ width: BOTAO, height: BOTAO, borderRadius: BOTAO / 2, backgroundColor: value ? colors.superficie.fundo : colors.texto.secundario }, bola]} />
      </View>
    </Pressable>
  );
}
