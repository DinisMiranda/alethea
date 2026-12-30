import { View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, Screen, Text } from '@/components/ui';

/** AUTH: escolher entre iniciar sessão e criar conta. */
export default function AuthChoice() {
  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: spacing.xxl }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ marginTop: 'auto', marginBottom: 'auto', gap: spacing.m, paddingHorizontal: 4 }}>
        <Button label="Iniciar sessão" onPress={() => router.push('/(auth)/login')} />
        <Button label="Criar conta" variant="contorno" onPress={() => router.push('/(auth)/registo')} />
        <Text variant="corpo/m" tone="secundario" align="center" style={{ marginTop: spacing.xxl, paddingHorizontal: spacing.xl }}>
          Campanhas, personagens e sessões num só lugar.
        </Text>
      </View>
    </Screen>
  );
}
