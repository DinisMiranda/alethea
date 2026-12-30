import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, LinkTexto, Screen, Text, TextField } from '@/components/ui';
import { useAuth } from '@/lib/auth';

type Errors = Partial<Record<'username' | 'email' | 'password' | 'form', string>>;

/** REG: nome de utilizador, email e palavra-passe. */
export default function Registo() {
  const register = useAuth((s) => s.register);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const e: Errors = {};
    if (username.trim().length < 2) e.username = 'Escreve um nome com pelo menos 2 letras.';
    if (!email.includes('@')) e.email = 'Escreve um email válido.';
    if (password.length < 8) e.password = 'Usa pelo menos 8 caracteres.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await register(username.trim(), email.trim().toLowerCase(), password);
      router.replace('/(app)');
    } catch (err) {
      setErrors({ form: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: spacing.xl }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ marginTop: spacing.xl, gap: spacing.xs }}>
        <Text variant="display/m">Junta-te à aventura</Text>
        <Text variant="corpo/m">Cria uma conta para começares a tua história.</Text>
      </View>
      <View style={{ marginTop: spacing.l, gap: spacing.m }}>
        <TextField label="Nome de utilizador" placeholder="Ex.: vex_da_ordem" autoCapitalize="none" value={username} onChangeText={setUsername} error={errors.username} />
        <TextField label="Email" placeholder="nome@exemplo.pt" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} error={errors.email} />
        <TextField label="Palavra-passe" secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} onSubmitEditing={submit} />
        {errors.form ? <Text variant="corpo/s" tone="perigo" accessibilityLiveRegion="polite">{errors.form}</Text> : null}
      </View>
      <Text variant="corpo/xs" align="center" style={{ marginTop: spacing.l }}>
        Ao criar conta, aceitas os Termos e a Política de Privacidade.
      </Text>
      <View style={{ marginTop: spacing.m, paddingHorizontal: 4 }}>
        <Button label="Criar conta" onPress={submit} loading={loading} />
      </View>
      <LinkTexto pergunta="Já tens conta?" label="Iniciar sessão" href="/(auth)/login" />
    </Screen>
  );
}
