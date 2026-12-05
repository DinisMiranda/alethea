import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { NavBar } from '@/components/NavBar';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';

export default function AppLayout() {
  const user = useAuth((s) => s.user);
  const { colors } = useTheme();
  if (!user) return <Redirect href="/(auth)" />;

  return (
    <Tabs
      tabBar={(props) => <NavBar {...(props as unknown as Parameters<typeof NavBar>[0])} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.superficie.fundo } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="campanhas" options={{ title: 'Campanhas' }} />
      <Tabs.Screen name="personagens" options={{ title: 'Personagens' }} />
      <Tabs.Screen name="dados" options={{ title: 'Dados' }} />
      <Tabs.Screen name="notas" options={{ title: 'Notas' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
