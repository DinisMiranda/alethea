import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { radius, spacing } from '@alethea/tokens';
import { Button, ListRow, Rotulo, Text, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { keys, useApiMutation } from '@/lib/queries';
import type { CampaignDetail } from '@/lib/types';
import { useTheme } from '@/theme';

/** Formata o código com um traço a meio para ler em voz alta à mesa: D7V-42Q. */
export const formatarCodigo = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;

/** Código da campanha, copiar e partilhar; o mestre também convida por nome de utilizador. */
export function Convite({ campanha, mestre }: { campanha: CampaignDetail; mestre: boolean }) {
  const { colors } = useTheme();
  const [username, setUsername] = useState('');
  const [enviados, setEnviados] = useState<string[]>([]);
  const [copiado, setCopiado] = useState(false);
  const convidar = useApiMutation((u: string) => api(`/campaigns/${campanha.id}/invites`, { method: 'POST', json: { username: u } }), [keys.campaign(campanha.id)]);
  const codigo = formatarCodigo(campanha.joinCode);
  const link = `alethea://campanhas/entrar?codigo=${campanha.joinCode}`;
  const enviar = () => {
    const u = username.trim();
    convidar.mutate(u, { onSuccess: () => { setEnviados((e) => [...e, u]); setUsername(''); } });
  };
  const erro = erroDe(convidar.error, { 404: 'Não existe ninguém com esse nome de utilizador.' });

  return (
    <View style={{ gap: spacing.s }}>
      <View style={{ backgroundColor: colors.superficie.campo, borderRadius: radius.m, padding: spacing.s, gap: spacing.xs }}>
        <Rotulo>Código da campanha</Rotulo>
        <Text selectable accessibilityLabel={`Código ${campanha.joinCode.split('').join(' ')}`} align="center"
          variant="titulo/s" style={{ letterSpacing: 2, marginBottom: spacing.xs }}>{codigo}</Text>
      </View>
      {mestre ? (
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button label={copiado ? 'Código copiado' : 'Copiar código'} variant="suave" size="m"
              onPress={() => Clipboard.setStringAsync(codigo).then(() => setCopiado(true)).catch(() => setCopiado(false))} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Partilhar…" variant="contorno" size="m"
              onPress={() => Share.share({ message: `Junta-te à minha mesa "${campanha.name}" na Alethea com o código ${codigo}.\n${link}` })} />
          </View>
        </View>
      ) : null}
      {mestre ? (
        <View style={{ gap: spacing.xs }}>
          <TextField label="Convidar por nome de utilizador" placeholder="ex.: maria" autoCapitalize="none" autoCorrect={false}
            value={username} onChangeText={setUsername} error={erro} onSubmitEditing={enviar} />
          <Button label="Enviar convite" variant="contorno" size="m" disabled={username.trim().length < 2} loading={convidar.isPending} onPress={enviar} />
        </View>
      ) : null}
      {enviados.map((u) => <ListRow key={u} title={u} subtitle="Convite enviado" meta="Aguardar" />)}
    </View>
  );
}
