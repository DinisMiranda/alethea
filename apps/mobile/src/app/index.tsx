import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { duration, spacing } from '@alethea/tokens';
import { LogoHorizontal, LogoSymbol, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/auth';

/** SPLASH: símbolo, logótipo e lema. Depois segue para o login ou para a app. */
export default function Splash() {
  const { ready, user } = useAuth();
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1600);
    return () => clearTimeout(t);
  }, []);

  if (done && ready) return <Redirect href={user ? '/(app)' : '/(auth)'} />;

  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View entering={FadeIn.duration(duration.lenta)} style={{ alignItems: 'center', gap: 52 }}>
          <LogoSymbol size={100} />
          <LogoHorizontal height={34} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(duration.lenta).duration(duration.lenta)} style={{ marginTop: 112 }}>
          <Text variant="corpo/m" align="center">Cada história começa à mesa.</Text>
        </Animated.View>
      </View>
      <Text variant="corpo/xs" tone="marca" align="center" style={{ marginBottom: spacing.xxl * 2, letterSpacing: 0.5 }}>
        JOGA · CRIA · DESCOBRE
      </Text>
    </Screen>
  );
}
