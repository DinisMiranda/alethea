import { ScrollView, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Header, Interruptor, ListRow, Rotulo, Screen, Segmented, Text } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { juntarNotificacoes, NOTIFICACOES_PADRAO } from '@/lib/preferencias';
import { useGuardarPerfil, useProfile } from '@/lib/queries';
import type { Notificacoes } from '@/lib/types';

/** Linha com interruptor: toda a linha liga e desliga; o interruptor só mostra o estado. */
function Opcao({ titulo, subtitulo, valor, onChange }: { titulo: string; subtitulo?: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <ListRow title={titulo} subtitle={subtitulo} accessibilityRole="switch" accessibilityState={{ checked: valor }} onPress={() => onChange(!valor)}
      right={<Interruptor value={valor} onChange={onChange} label={titulo} decorativo />} />
  );
}

/** P4 · Notificações: o que a Alethea te avisa. Guardado no perfil. */
export default function NotificacoesPrefs() {
  const perfil = useProfile();
  const guardar = useGuardarPerfil();
  const atual: Notificacoes = { ...NOTIFICACOES_PADRAO, ...perfil.data?.preferences?.notificacoes };
  const mudar = (m: Partial<Notificacoes>) => guardar.mutate({ preferences: { notificacoes: juntarNotificacoes(atual, m) } });

  return (
    <Screen largura="texto">
      <Header title="Notificações" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View>
          <Rotulo>Sessões</Rotulo>
          <Opcao titulo="Sessões agendadas" subtitulo="Quando o mestre marca uma sessão" valor={atual.sessoes} onChange={(v) => mudar({ sessoes: v })} />
          <Opcao titulo="Lembrete antes da sessão" valor={atual.lembreteAtivo} onChange={(v) => mudar({ lembreteAtivo: v })} />
          {atual.lembreteAtivo ? (
            <View style={{ paddingVertical: spacing.s }}>
              <Segmented variant="contido" label="Quando lembrar" value={atual.lembrete} onChange={(v) => mudar({ lembrete: v })}
                options={[{ value: '1h', label: '1 hora antes' }, { value: '1d', label: '1 dia antes' }]} />
            </View>
          ) : null}
        </View>
        <View>
          <Rotulo>Campanhas</Rotulo>
          <Opcao titulo="Convites para mesas" valor={atual.convites} onChange={(v) => mudar({ convites: v })} />
        </View>
        <Text variant="corpo/s" tone="secundario">
          As escolhas ficam guardadas na tua conta. Os avisos no telemóvel e no relógio chegam numa próxima versão.
        </Text>
        {guardar.error ? <Text variant="corpo/s" tone="perigo">{erroDe(guardar.error)}</Text> : null}
      </ScrollView>
    </Screen>
  );
}
