import Svg, { Path } from 'react-native-svg';

/** Ícone do d20: o ícone-chave da app (capítulo 08). */
export function D20Icon({ size = 37, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.4} strokeLinejoin="round">
      <Path d="M12 2 L21 7 L21 17 L12 22 L3 17 L3 7 Z" />
      <Path d="M12 7 L17 15 L7 15 Z" />
      <Path d="M12 2 L12 7 M3 7 L12 7 L21 7 M3 7 L7 15 M21 7 L17 15 M7 15 L3 17 M17 15 L21 17 M7 15 L12 22 L17 15" />
    </Svg>
  );
}
