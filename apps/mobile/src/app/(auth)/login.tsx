import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, LinkTexto, Screen, Text, TextField } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';

/** LOGIN: email e palavra-passe; o serviço Auth devolve um JWT. */
export default function Login() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email.includes('@')) return setErrors({ email: 'Escreve um email válido.' });
    if (password.length < 8) return setErrors({ password: 'A palavra-passe tem pelo menos 8 caracteres.' });
    setErrors({});
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace('/(app)');
    } catch (e) {
      setErrors({ password: e instanceof ApiError && e.status === 401 ? 'Email ou palavra-passe errados.' : (e as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: spacing.xl }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ marginTop: spacing.xxl, gap: spacing.xs }}>
        <Text variant="display/m">Bem-vindo de volta</Text>
        <Text variant="corpo/m">A tua mesa está à tua espera.</Text>
      </View>
      <View style={{ marginTop: spacing.xl, gap: spacing.m }}>
        <TextField label="Email" placeholder="nome@exemplo.pt" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} error={errors.email} />
        <TextField label="Palavra-passe" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} error={errors.password} onSubmitEditing={submit} />
      </View>
      <Link href="/(auth)/recuperar" asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: 'flex-end', marginTop: spacing.xs, minHeight: 44, justifyContent: 'center' }}>
          <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>Esqueceste-te da palavra-passe?</Text>
        </Pressable>
      </Link>
      <View style={{ marginTop: spacing.m, paddingHorizontal: 4 }}>
        <Button label="Entrar" onPress={submit} loading={loading} />
      </View>
      <LinkTexto pergunta="Ainda não tens conta?" label="Criar conta" href="/(auth)/registo" />
    </Screen>
  );
}
