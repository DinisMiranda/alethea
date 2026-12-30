import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { CombateAoVivo } from '@/components/combate/CombateAoVivo';
import { MenuDados } from '@/components/MenuDados';
import { NavBar } from '@/components/NavBar';
import { LembretesSync } from '@/components/offline/LembretesSync';
import { OfflineSync } from '@/components/offline/OfflineSync';
import { PreferenciasSync } from '@/components/PreferenciasSync';
import { PrimeiroAcesso } from '@/components/PrimeiroAcesso';
import { useAuth } from '@/lib/auth';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

export default function AppLayout() {
  const user = useAuth((s) => s.user);
  const { colors } = useTheme();
  const { rail } = useLayout();
  if (!user) return <Redirect href="/(auth)" />;

  return (
    <>
      <Tabs
        tabBar={(props) => <NavBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.superficie.fundo }, tabBarPosition: rail ? 'left' : 'bottom' }}
      >
        <Tabs.Screen name="index" options={{ title: 'Início' }} />
        <Tabs.Screen name="campanhas" options={{ title: 'Campanhas' }} />
        <Tabs.Screen name="personagens" options={{ title: 'Personagens' }} />
        {/* Os Dados saíram da barra: abrem-se pelo Menu dos Dados ("Mais opções"). */}
        <Tabs.Screen name="dados" options={{ title: 'Dados' }} />
        <Tabs.Screen name="notas" options={{ title: 'Notas' }} />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
      </Tabs>
      <MenuDados />
      <CombateAoVivo />
      <PreferenciasSync />
      <PrimeiroAcesso />
      <OfflineSync />
      <LembretesSync />
    </>
  );
}
