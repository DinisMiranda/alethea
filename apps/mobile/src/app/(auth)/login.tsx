import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, Screen, Text, TextField } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';

/** LOGIN: email e palavra-passe; o serviço Auth devolve um JWT. */
export default function Login() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email.includes('@')) return setError('Escreve um email válido.');
    if (password.length < 8) return setError('A palavra-passe tem pelo menos 8 caracteres.');
    setError(undefined);
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace('/(app)');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? 'Email ou palavra-passe errados.' : (e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: 72 }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ marginTop: 128, gap: spacing.xs }}>
        <Text variant="display/m">Bem-vindo de volta</Text>
        <Text variant="corpo/m">A tua mesa está à tua espera.</Text>
      </View>
      <View style={{ marginTop: spacing.xxl, gap: spacing.l }}>
        <TextField label="Email" placeholder="nome@exemplo.pt" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} />
        <TextField label="Palavra-Passe" placeholder="********" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} error={error} onSubmitEditing={submit} />
      </View>
      <Link href="/(auth)/recuperar" asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: 'flex-end', marginTop: spacing.l, minHeight: 44, justifyContent: 'center' }}>
          <Text variant="corpo/xs" tone="marca" style={{ fontFamily: 'AfacadFlux_600SemiBold' }}>Esqueceste-te da palavra-passe?</Text>
        </Pressable>
      </Link>
      <View style={{ marginTop: spacing.xl, paddingHorizontal: 4 }}>
        <Button label="Entrar" onPress={submit} loading={loading} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 'auto', marginBottom: spacing.xxl, gap: spacing.xs }}>
        <Text variant="corpo/m" tone="secundario">Ainda não tens conta?</Text>
        <Link href="/(auth)/registo" replace>
          <Text variant="corpo/m" tone="secundario" style={{ textDecorationLine: 'underline' }}>Criar conta</Text>
        </Link>
      </View>
    </Screen>
  );
}
