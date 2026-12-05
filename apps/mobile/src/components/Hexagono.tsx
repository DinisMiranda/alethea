import Svg, { Path, Polygon } from 'react-native-svg';
import { View } from 'react-native';
import { fonts } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './ui';

/** Hexágono com contorno dourado: atributos da ficha e faces dos dados (capítulo 08 do DS2). */
export function Hexagono({ value, size = 56, chevrons = false, filled = false }: { value: string | number; size?: number; chevrons?: boolean; filled?: boolean }) {
  const { colors } = useTheme();
  const cor = filled ? colors.texto.sobreMarca : colors.texto.marca;
  const traco = filled ? colors.texto.sobreMarca : colors.borda.marca;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Polygon points="26,8 74,8 97,50 74,92 26,92 3,50" fill="none" stroke={traco} strokeWidth={4} strokeLinejoin="round" />
        {chevrons ? (
          <>
            <Path d="M14 34 L4 50 L14 66 M22 34 L12 50 L22 66" fill="none" stroke={traco} strokeWidth={3} transform="translate(-10 0)" />
            <Path d="M86 34 L96 50 L86 66 M78 34 L88 50 L78 66" fill="none" stroke={traco} strokeWidth={3} transform="translate(10 0)" />
          </>
        ) : null}
      </Svg>
      <Text style={{ fontFamily: fonts.gotica, fontSize: size * 0.48, color: cor, marginTop: -size * 0.04 }}>{value}</Text>
    </View>
  );
}
