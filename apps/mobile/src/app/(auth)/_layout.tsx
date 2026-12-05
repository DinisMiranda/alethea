import { Redirect, Stack } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuth } from '@/lib/auth';

export default function AuthLayout() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  if (user) return <Redirect href="/(app)" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.superficie.fundo } }} />;
}
