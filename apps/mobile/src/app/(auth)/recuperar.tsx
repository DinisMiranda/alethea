import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { CircleHelp } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, Screen, Text, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';

type Errors = Partial<Record<'email' | 'code' | 'password', string>>;

/** A5 · Recuperar palavra-passe: pede um código por email e define uma palavra-passe nova. */
export default function Recuperar() {
  const { colors } = useTheme();
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const destino = email.trim().toLowerCase();

  async function pedir() {
    if (!email.includes('@')) return setErrors({ email: 'Escreve um email válido.' });
    setErrors({});
    setLoading(true);
    try {
      await api('/auth/password/forgot', { method: 'POST', json: { email: destino } });
      setEnviado(true);
    } catch (e) {
      setErrors({ email: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }

  async function redefinir() {
    const e: Errors = {};
    if (code.replace(/[\s-]/g, '').length !== 8) e.code = 'O código tem 8 caracteres.';
    if (password.length < 8) e.password = 'Usa pelo menos 8 caracteres.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await api('/auth/password/reset', { method: 'POST', json: { email: destino, code, password } });
    } catch (err) {
      setErrors({ code: (err as Error).message });
      return setLoading(false);
    }
    // A palavra-passe já mudou: se a entrada automática falhar, segue para o login.
    try {
      await login(destino, password);
      router.replace('/(app)');
    } catch {
      router.replace('/(auth)/login');
    }
  }

  function outroEmail() {
    setEnviado(false);
    setCode('');
    setPassword('');
    setErrors({});
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: 72 }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ alignItems: 'center', marginTop: enviado ? 64 : 112, gap: spacing.m }}>
        <CircleHelp size={72} color={colors.icone.marca} strokeWidth={1.4} />
        <Text variant="display/m" align="center">Recuperar acesso</Text>
        <Text variant="corpo/m" align="center">
          {enviado
            ? `Se houver uma conta com ${destino}, vais receber um código, válido durante 15 minutos. Podes pedir outro ao fim de 1 minuto.`
            : 'Introduz o teu email. Vamos enviar-te um código para definires uma nova palavra-passe.'}
        </Text>
      </View>
      {enviado ? (
        <View style={{ marginTop: spacing.xl, gap: spacing.l }}>
          <TextField label="Código" placeholder="K7MP2XQA" autoCapitalize="characters" autoCorrect={false} autoComplete="one-time-code" value={code} onChangeText={setCode} error={errors.code} />
          <TextField label="Nova Palavra-Passe" placeholder="********" secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} onSubmitEditing={redefinir} />
        </View>
      ) : (
        <View style={{ marginTop: spacing.xxl }}>
          <TextField label="Email" placeholder="nome@exemplo.pt" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} error={errors.email} onSubmitEditing={pedir} />
        </View>
      )}
      <View style={{ marginTop: spacing.xl, paddingHorizontal: 4 }}>
        {enviado
          ? <Button label="Mudar palavra-passe" onPress={redefinir} loading={loading} />
          : <Button label="Enviar código" onPress={pedir} loading={loading} />}
      </View>
      {enviado ? (
        <Pressable accessibilityRole="button" onPress={outroEmail} disabled={loading} style={{ alignSelf: 'center', marginTop: spacing.m, minHeight: 44, justifyContent: 'center' }}>
          <Text variant="corpo/m" tone="marca">Não recebi o código</Text>
        </Pressable>
      ) : null}
      <View style={{ alignItems: 'center', marginTop: 'auto', marginBottom: spacing.xxl }}>
        <Link href="/(auth)/login" replace>
          <Text variant="corpo/m" tone="secundario" style={{ textDecorationLine: 'underline' }}>Voltar ao início de sessão</Text>
        </Link>
      </View>
    </Screen>
  );
}
