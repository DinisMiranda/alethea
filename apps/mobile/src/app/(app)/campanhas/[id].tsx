import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { radius, spacing } from '@alethea/tokens';
import { Button, Header, ListRow, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { keys, useApiMutation, useCampaign } from '@/lib/queries';
import { ESTADO_CAMPANHA, PAPEL } from '@/lib/sistemas';
import { useTheme } from '@/theme';

/** Formata o código com um traço a meio para ler em voz alta à mesa: D7V-42Q. */
const formatar = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;

/** C4 · Convidar jogadores (passo 3 da criação) e página da campanha: código, convites e quem está na mesa. */
export default function Campanha() {
  const { colors } = useTheme();
  const { id, novo } = useLocalSearchParams<{ id: string; novo?: string }>();
  const me = useAuth((s) => s.user);
  const { data: c, isLoading, isError } = useCampaign(id);
  const [username, setUsername] = useState('');
  const [enviados, setEnviados] = useState<string[]>([]);
  const [copiado, setCopiado] = useState(false);

  const convidar = useApiMutation((u: string) => api(`/campaigns/${id}/invites`, { method: 'POST', json: { username: u } }), [keys.campaign(id)]);
  const sair = useApiMutation(() => api(`/campaigns/${id}/members/${me?.id}`, { method: 'DELETE' }), [['campaigns']]);

  if (isLoading || !c) {
    return (
      <Screen>
        <Header title="Campanha" back />
        {isError ? <Text tone="secundario">Não foi possível abrir esta campanha.</Text> : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }

  const mestre = c.role === 'mestre';
  const link = `alethea://campanhas/entrar?codigo=${c.joinCode}`;
  const enviar = () => {
    const u = username.trim();
    convidar.mutate(u, { onSuccess: () => { setEnviados((e) => [...e, u]); setUsername(''); } });
  };
  const erro = erroDe(convidar.error, { 404: 'Não existe ninguém com esse nome de utilizador.' });

  return (
    <Screen>
      <Header title={novo ? 'Convidar jogadores' : c.name} back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <Rotulo>{novo ? 'Passo 3 de 3 · Convites' : `${c.system} · ${ESTADO_CAMPANHA[c.status]}`}</Rotulo>
        {c.description && !novo ? <Text variant="corpo/s" tone="secundario">{c.description}</Text> : null}

        <View style={{ backgroundColor: colors.superficie.campo, borderRadius: radius.m, padding: spacing.s, gap: spacing.xs }}>
          <Rotulo>Código da campanha</Rotulo>
          <Text selectable accessibilityLabel={`Código ${c.joinCode.split('').join(' ')}`} align="center"
            variant="titulo/s" style={{ letterSpacing: 2, marginBottom: spacing.xs }}>{formatar(c.joinCode)}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button label={copiado ? 'Código copiado' : 'Copiar código'} variant="suave" size="m"
              onPress={() => Clipboard.setStringAsync(formatar(c.joinCode)).then(() => setCopiado(true)).catch(() => setCopiado(false))} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Partilhar…" variant="contorno" size="m"
              onPress={() => Share.share({ message: `Junta-te à minha mesa "${c.name}" na Alethea com o código ${formatar(c.joinCode)}.\n${link}` })} />
          </View>
        </View>

        {mestre ? (
          <View style={{ gap: spacing.xs }}>
            <TextField label="Convidar por nome de utilizador" placeholder="ex.: maria" autoCapitalize="none" autoCorrect={false}
              value={username} onChangeText={setUsername} error={erro} onSubmitEditing={enviar} />
            <Button label="Enviar convite" variant="contorno" size="m" disabled={username.trim().length < 2} loading={convidar.isPending} onPress={enviar} />
          </View>
        ) : null}

        <View>
          <Rotulo>Na mesa · {c.members.length}</Rotulo>
          {c.members.map((m) => (
            <ListRow key={m.userId} title={m.userId === me?.id ? 'Tu' : (m.username ?? 'Jogador')} subtitle={PAPEL[m.role]}
              meta={m.role === 'mestre' ? 'Criador' : 'Aceite'} />
          ))}
          {enviados.map((u) => <ListRow key={u} title={u} subtitle="Convite enviado" meta="Aguardar" />)}
        </View>

        {c.houseRules?.length && !novo ? (
          <View>
            <Rotulo>Regras da casa</Rotulo>
            {c.houseRules.map((r) => <ListRow key={r.texto} title={r.texto} meta={r.ativa ? 'Ligado' : 'Desligado'} />)}
          </View>
        ) : null}

        {novo ? (
          <Button label="Concluir" size="m" onPress={() => router.replace('/campanhas')} />
        ) : !mestre ? (
          <Button label="Sair da campanha" variant="perigo" size="m" loading={sair.isPending}
            onPress={() => sair.mutate(undefined, { onSuccess: () => router.replace('/campanhas') })} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
