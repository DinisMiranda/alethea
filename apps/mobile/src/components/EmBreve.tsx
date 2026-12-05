import { View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Screen, Text } from './ui';

/** Ecrã provisório para os separadores que ainda vão ser passados do Figma. */
export function EmBreve({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <Screen>
      <View style={{ marginTop: spacing.xxl, gap: spacing.s }}>
        <Text variant="titulo/l">{titulo}</Text>
        <Text variant="corpo/m" tone="secundario">{descricao}</Text>
      </View>
    </Screen>
  );
}
