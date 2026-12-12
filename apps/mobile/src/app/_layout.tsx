import { useEffect } from 'react';
import { Dimensions, Platform } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { GrenzeGotisch_400Regular, GrenzeGotisch_600SemiBold } from '@expo-google-fonts/grenze-gotisch';
import {
  AfacadFlux_300Light, AfacadFlux_400Regular, AfacadFlux_500Medium, AfacadFlux_600SemiBold, AfacadFlux_700Bold,
} from '@expo-google-fonts/afacad-flux';
import { CinzelDecorative_700Bold } from '@expo-google-fonts/cinzel-decorative';
import { AletheaThemeProvider, useTheme } from '@/theme';
import { useAuth } from '@/lib/auth';
import { BREAKPOINTS } from '@/lib/layout';
import { queryClient } from '@/lib/queryClient';

SplashScreen.preventAutoHideAsync();

// Telemóveis ficam em retrato (a Ficha e a Home não estão desenhadas em paisagem); o iPad roda à vontade.
// Só tem efeito num build de desenvolvimento: o Expo Go ignora a orientação do app.json.
if (Platform.OS !== 'web') {
  const { width, height } = Dimensions.get('screen');
  if (Math.min(width, height) < BREAKPOINTS.medio) {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }
}


function RootStack() {
  const { colors, name } = useTheme();
  return (
    <>
      <StatusBar style={name === 'escuro' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.superficie.fundo }, animation: 'fade' }} />
    </>
  );
}

export default function RootLayout() {
  const restore = useAuth((s) => s.restore);
  const [fontsLoaded] = useFonts({
    GrenzeGotisch_400Regular, GrenzeGotisch_600SemiBold,
    AfacadFlux_300Light, AfacadFlux_400Regular, AfacadFlux_500Medium, AfacadFlux_600SemiBold, AfacadFlux_700Bold,
    CinzelDecorative_700Bold,
  });

  useEffect(() => {
    restore();
  }, [restore]);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AletheaThemeProvider>
          <RootStack />
        </AletheaThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
