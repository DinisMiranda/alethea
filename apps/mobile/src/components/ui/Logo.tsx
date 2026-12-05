import { View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { fonts } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

/** Símbolo: a letra A num losango duplo (capítulo 03 · Marca). Nunca rodar nem deformar. */
export function LogoSymbol({ size = 100 }: { size?: number }) {
  const { colors } = useTheme();
  const c = colors.texto.marca;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Alethea">
      <Path d="M50 2 L98 50 L50 98 L2 50 Z" stroke={c} strokeWidth={2} fill="none" />
      <Path d="M50 18 L82 50 L50 82 L18 50 Z" stroke={c} strokeWidth={2} fill="none" />
      <SvgText x="50" y="62" fontSize="34" fill={c} fontFamily={fonts.logotipo} textAnchor="middle">
        A
      </SvgText>
    </Svg>
  );
}

/** Logótipo horizontal: símbolo pequeno + lettering ALETHEA em Cinzel Decorative. */
export function LogoHorizontal({ height = 32 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: height * 0.3 }} accessibilityRole="header" accessibilityLabel="Alethea">
      <LogoSymbol size={height} />
      <Text style={{ fontFamily: fonts.logotipo, fontSize: height * 0.88, color: colors.texto.marca, letterSpacing: 1 }}>
        ALETHEA
      </Text>
    </View>
  );
}
