import { View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function Perfil() {
  const { user, logout } = useAuth();
  return (
    <Screen>
      <View style={{ marginTop: spacing.xxl, gap: spacing.xs }}>
        <Text variant="titulo/l">Perfil</Text>
        <Text variant="corpo/l">{user?.username}</Text>
        <Text variant="corpo/s" tone="secundario">{user?.email}</Text>
      </View>
      <View style={{ marginTop: 'auto', marginBottom: spacing.xl }}>
        <Button label="Terminar sessão" variant="perigo" onPress={logout} />
      </View>
    </Screen>
  );
}
