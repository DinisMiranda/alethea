import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Silhuetas dos dados, desenhadas para o Alethea (traço de 1,5 sobre 28). */
const CAMINHOS: Record<number, string[]> = {
  4: ['M14 3 25.5 23.5H2.5Z M14 3V16.5 M2.5 23.5 14 16.5 25.5 23.5'],
  6: ['M14 3 24 8.5V19.5L14 25 4 19.5V8.5Z M4 8.5 14 14 24 8.5 M14 14V25'],
  8: ['M14 2.5 24.5 14 14 25.5 3.5 14Z M3.5 14H24.5 M14 2.5 11.5 14 14 25.5'],
  10: ['M14 2.5 25 12 14 25.5 3 12Z M3 12 14 16.5 25 12 M14 16.5V25.5 M14 2.5V16.5'],
  12: ['M14 2.5 25.4 10.8 21.1 24.2H6.9L2.6 10.8Z M14 20.5 8.3 16.4 10.5 9.6H17.5L19.7 16.4Z M14 20.5V24.2 M8.3 16.4 4.8 17.5 M10.5 9.6 8.3 6.6 M17.5 9.6 19.7 6.6 M19.7 16.4 23.2 17.5'],
  20: ['M14 2 24.4 8V20L14 26 3.6 20V8Z M14 8.5 19.5 18H8.5Z M14 8.5V2 M14 8.5 3.6 8 M14 8.5 24.4 8 M19.5 18 24.4 8 M19.5 18 24.4 20 M19.5 18 14 26 M8.5 18 3.6 8 M8.5 18 3.6 20 M8.5 18 14 26'],
  100: ['M9 3.5 15.5 9.5 9 21.5 2.5 9.5Z M2.5 9.5 9 12.5 15.5 9.5 M9 12.5V21.5', 'M19 6.5 25.5 12.5 19 24.5 12.5 12.5Z', 'M12.5 12.5 19 15.5 25.5 12.5 M19 15.5V24.5'],
};

/** `fundo` tapa o primeiro dado atrás do segundo, no d100. */
export function GlifoDado({ lados, size = 28, color, fundo, preenchido }: { lados: number; size?: number; color: string; fundo?: string; preenchido?: string }) {
  const caminhos = CAMINHOS[lados] ?? CAMINHOS[20];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 28 28">
      {caminhos.map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={1.5} strokeLinejoin="round"
          fill={lados === 100 && i === 1 ? (fundo ?? 'none') : i === 0 && preenchido ? preenchido : 'none'} />
      ))}
      </Svg>
    </View>
  );
}
