import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { LogOut } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Button, Header, ListRow, Rotulo, Screen, Sheet } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useProfile } from '@/lib/queries';
import { useTheme } from '@/theme';

const NOME_TEMA = { escuro: 'Escuro', claro: 'Claro', automatico: 'Automático' } as const;

/** P8 · Definições: conta, preferências da app e terminar sessão. */
export default function Definicoes() {
  const { aparencia } = useTheme();
  const perfil = useProfile();
  const logout = useAuth((s) => s.logout);
  const [sair, setSair] = useState(false);
  const versao = Constants.expoConfig?.version;

  return (
    <Screen largura="texto">
      <Header title="Definições" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View>
          <Rotulo>Conta</Rotulo>
          <ListRow title="Conta e palavra-passe" subtitle={perfil.data?.email} chevron onPress={() => router.push('/perfil/conta')} />
          <ListRow title="Privacidade" chevron onPress={() => router.push('/perfil/privacidade')} />
        </View>
        <View>
          <Rotulo>App</Rotulo>
          <ListRow title="Idioma" meta="Português" metaTone="secundario" emBreve />
          <ListRow title="Tema e acessibilidade" meta={NOME_TEMA[aparencia.tema]} metaTone="secundario" chevron onPress={() => router.push('/perfil/tema')} />
          <ListRow title="Sobre a Alethea" meta={versao ? `Versão ${versao}` : undefined} metaTone="secundario" chevron onPress={() => router.push('/perfil/sobre')} />
        </View>
        <ListRow title="Terminar sessão" titleTone="perigo" onPress={() => setSair(true)} />
      </ScrollView>

      <Sheet visible={sair} posicao="fundo" Icon={LogOut} title="Terminar sessão?" texto="Voltas a entrar com o teu email e a palavra-passe." onClose={() => setSair(false)}>
        <Button label="Terminar sessão" variant="perigo" size="m" onPress={() => { setSair(false); void logout(); }} />
        <Button label="Cancelar" variant="suave" size="m" onPress={() => setSair(false)} />
      </Sheet>
    </Screen>
  );
}
