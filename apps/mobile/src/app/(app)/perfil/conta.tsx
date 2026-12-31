import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Check, Trash2 } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Button, Header, ListRow, Rotulo, Screen, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCampaigns, useEliminarConta, useMudarPassword, useProfile } from '@/lib/queries';

/** P9 · Conta e palavra-passe. Faltam os dois fatores e as sessões por aparelho, que o Auth não tem. */
export default function Conta() {
  const perfil = useProfile();
  const [aberto, setAberto] = useState<'password' | 'mudada' | 'eliminar' | null>(null);
  const fechar = () => setAberto(null);

  return (
    <Screen largura="texto">
      <Header title="Conta" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View>
          <Rotulo>Dados da conta</Rotulo>
          <ListRow title="Email" subtitle={perfil.data?.email} />
          <ListRow title="Nome de utilizador" subtitle={perfil.data ? `@${perfil.data.username}` : undefined} />
        </View>
        <View>
          <Rotulo>Segurança</Rotulo>
          <ListRow title="Mudar a palavra-passe" chevron onPress={() => setAberto('password')} />
        </View>
        <ListRow title="Eliminar a conta" titleTone="perigo" onPress={() => setAberto('eliminar')} />
      </ScrollView>

      {aberto === 'password' ? <PasswordSheet onMudada={() => setAberto('mudada')} onClose={fechar} /> : null}
      {aberto === 'mudada' ? (
        <Sheet visible posicao="fundo" Icon={Check} title="Palavra-passe mudada" texto="Usa a nova da próxima vez que entrares." onClose={fechar}>
          <Button label="Fechar" size="m" onPress={fechar} />
        </Sheet>
      ) : null}
      {aberto === 'eliminar' && perfil.data ? <EliminarSheet username={perfil.data.username} onClose={fechar} /> : null}
    </Screen>
  );
}

function PasswordSheet({ onMudada, onClose }: { onMudada: () => void; onClose: () => void }) {
  const mudar = useMudarPassword();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [curta, setCurta] = useState(false);
  const erro = erroDe(mudar.error) ?? (mudar.isError ? 'Não foi possível mudar a palavra-passe.' : undefined);
  const daAtual = erroDe(mudar.error, { 403: '403' }) === '403';

  const guardar = () => {
    if (nova.length < 8) { setCurta(true); return; }
    mudar.mutate({ atual, nova }, { onSuccess: onMudada });
  };

  return (
    <Sheet visible title="Mudar a palavra-passe" onClose={onClose}>
      <View style={{ gap: spacing.m }}>
        <TextField label="Palavra-passe atual" secureTextEntry autoComplete="current-password" value={atual} onChangeText={(t) => { setAtual(t); if (mudar.isError) mudar.reset(); }} error={daAtual ? erro : undefined} />
        <TextField label="Nova palavra-passe" secureTextEntry autoComplete="new-password" value={nova} onChangeText={(t) => { setNova(t); setCurta(false); }}
          error={curta ? 'Pelo menos 8 caracteres.' : undefined} onSubmitEditing={guardar} />
        {erro && !daAtual ? <Text variant="corpo/s" tone="perigo" accessibilityLiveRegion="polite">{erro}</Text> : null}
        <Button label="Mudar a palavra-passe" size="m" loading={mudar.isPending} disabled={!atual || !nova} onPress={guardar} />
        <Button label="Cancelar" variant="suave" size="m" onPress={onClose} />
      </View>
    </Sheet>
  );
}

/** Sem volta: diz o que se perde e pede o nome de utilizador escrito, para não acontecer por engano. */
function EliminarSheet({ username, onClose }: { username: string; onClose: () => void }) {
  const eliminar = useEliminarConta();
  const logout = useAuth((s) => s.logout);
  const mestre = useCampaigns('mestre').data?.length ?? 0;
  const [escrito, setEscrito] = useState('');
  const erro = erroDe(eliminar.error) ?? (eliminar.isError ? 'Não foi possível eliminar a conta.' : undefined);
  const campanhas = mestre ? ` ${mestre === 1 ? 'A campanha de que és mestre desaparece' : `As ${mestre} campanhas de que és mestre desaparecem`} para toda a mesa.` : '';

  return (
    <Sheet visible posicao="fundo" Icon={Trash2} title="Eliminar a conta?" texto={`Perdes as personagens, as notas e o histórico, sem volta.${campanhas}`} onClose={onClose}>
      <View style={{ gap: spacing.m }}>
        <TextField label={`Escreve ${username} para confirmar`} autoCapitalize="none" autoCorrect={false} autoComplete="off" value={escrito} onChangeText={setEscrito} error={erro} />
        <Button label="Eliminar a conta" variant="perigo" size="m" loading={eliminar.isPending} disabled={escrito.trim().replace(/^@/, '') !== username}
          onPress={() => eliminar.mutate(undefined, { onSuccess: () => { void logout(); } })} />
        <Button label="Cancelar" variant="suave" size="m" onPress={onClose} />
      </View>
    </Sheet>
  );
}
