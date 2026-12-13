import { Pressable, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Rotulo, Text } from '@/components/ui';
import { useTheme } from '@/theme';

export type MarcaProntidao = { id: string; rotulo: string; valor: string; feito: boolean; lido: string };

/** "Estamos prontos para jogar?": três marcas (sessão zero, fichas, próxima sessão) que levam a cada secção. */
export function Prontidao({ marcas, onIr }: { marcas: MarcaProntidao[]; onIr: (id: string) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="summary" accessibilityLabel={marcas.map((m) => m.lido).join('; ')}
      style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.borda.subtil }}>
      {marcas.map((m, i) => (
        <Pressable key={m.id} onPress={() => onIr(m.id)} accessibilityRole="button" accessibilityLabel={m.lido} accessibilityHint="Vai para a secção"
          style={({ pressed }) => ({ flex: 1, minHeight: 72, justifyContent: 'center', gap: spacing.xxs, paddingHorizontal: spacing.xs,
            borderLeftWidth: i ? 1 : 0, borderLeftColor: colors.borda.subtil, opacity: pressed ? 0.7 : 1 })}>
          <Rotulo accessibilityRole="text" numberOfLines={1}>{m.rotulo}</Rotulo>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
            {m.feito ? <View style={{ width: 7, height: 7, transform: [{ rotate: '45deg' }], backgroundColor: colors.borda.marca }} /> : null}
            <Text variant="nome/s" tone={m.feito ? 'principal' : 'secundario'} numberOfLines={1}>{m.valor}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
