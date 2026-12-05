import { useState } from 'react';
import { View } from 'react-native';
import { Link } from 'expo-router';
import { CircleHelp } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Button, LogoHorizontal, Screen, Text, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

/** A5 · Recuperar palavra-passe (RF03, desejável: o envio do email fica para depois). */
export default function Recuperar() {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', marginTop: 72 }}>
        <LogoHorizontal height={32} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 112, gap: spacing.m }}>
        <CircleHelp size={72} color={colors.icone.marca} strokeWidth={1.4} />
        <Text variant="display/m" align="center">Recuperar acesso</Text>
        <Text variant="corpo/m" align="center">
          {sent ? 'Se houver uma conta com esse email, vais receber um link em breve.' : 'Introduz o teu email. Vamos enviar-te um link para definires uma nova palavra-passe.'}
        </Text>
      </View>
      <View style={{ marginTop: spacing.xxl }}>
        <TextField label="Email" placeholder="nome@exemplo.pt" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
      </View>
      <View style={{ marginTop: spacing.xl, paddingHorizontal: 4 }}>
        <Button label="Enviar link" disabled={!email.includes('@') || sent} onPress={() => setSent(true)} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 'auto', marginBottom: spacing.xxl }}>
        <Link href="/(auth)/login" replace>
          <Text variant="corpo/m" tone="secundario" style={{ textDecorationLine: 'underline' }}>Voltar ao início de sessão</Text>
        </Link>
      </View>
    </Screen>
  );
}
