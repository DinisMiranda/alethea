import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme';

/**
 * Os cartões que espreitam dos lados de um carrossel desvanecem para o fundo (Drafts3, HOME).
 * Fica por cima da lista e não apanha toques.
 */
export function BordasDesvanecidas({ largura }: { largura: number }) {
  const { colors } = useTheme();
  const id = useId().replace(/:/g, '');
  if (largura <= 0) return null;
  const lado = (esq: boolean) => (
    <Svg width={largura} height="100%" style={{ position: 'absolute', top: 0, bottom: 0, [esq ? 'left' : 'right']: 0 }}>
      <Defs>
        <LinearGradient id={`${id}${esq ? 'e' : 'd'}`} x1={esq ? '0' : '1'} y1="0" x2={esq ? '1' : '0'} y2="0">
          <Stop offset="0" stopColor={colors.superficie.fundo} stopOpacity={0.95} />
          <Stop offset="1" stopColor={colors.superficie.fundo} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id}${esq ? 'e' : 'd'})`} />
    </Svg>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}>
      {lado(true)}
      {lado(false)}
    </View>
  );
}
