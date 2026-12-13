import { Pressable, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Hexagono } from './Hexagono';
import { Text } from './ui';

/** Botão de um dado (d4, d20…): hexágono num círculo dourado; o destaque fica preenchido e maior. */
export function DadoBotao({ lados, destaque, onPress }: { lados: number; destaque?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const size = destaque ? 80 : 60;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Lançar d${lados}`} onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', gap: spacing.xxs, opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={{ width: size, height: size, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center', backgroundColor: destaque ? colors.superficie.marca : colors.superficie.fundo }}>
        <Hexagono value={lados} size={size * 0.62} chevrons filled={destaque} />
      </View>
      <Text variant="corpo/xs" style={{ fontFamily: fonts.textoBold }}>d{lados}</Text>
    </Pressable>
  );
}
