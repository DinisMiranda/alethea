import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { fonts, radius, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Button, Chip, ListRow, Screen, Sheet, Text, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { keys, useApiMutation, useCampaigns, useCharacters, useNotifications, useProfile } from '@/lib/queries';
import { SISTEMAS } from '@/lib/sistemas';
import type { Preferences, Profile } from '@/lib/types';
import { useTheme } from '@/theme';

function Estatistica({ valor, rotulo }: { valor: number | string; rotulo: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${valor} ${rotulo}`} style={{ flex: 1, backgroundColor: colors.superficie.cartao, borderRadius: radius.m, paddingVertical: spacing.s, alignItems: 'center', gap: 2 }}>
      <Text tone="marca" style={{ fontFamily: fonts.gotica, fontSize: 30 }}>{valor}</Text>
      <Text variant="corpo/s" tone="marca">{rotulo}</Text>
    </View>
  );
}

/** P1 · Perfil: identidade, progresso do perfil, números da mesa e atalhos para definições. */
export default function Perfil() {
  const { colors, name: tema, setTheme } = useTheme();
  const logout = useAuth((s) => s.logout);
  const perfil = useProfile();
  const campanhas = useCampaigns();
  const personagens = useCharacters();
  const notificacoes = useNotifications();
  const [editar, setEditar] = useState<null | 'nome' | 'sistemas' | 'definicoes'>(null);
  const [nome, setNome] = useState('');
  const [sistemas, setSistemas] = useState<string[]>([]);

  const guardar = useApiMutation((b: { displayName?: string; preferences?: Preferences }) => api<Profile>('/users/me', { method: 'PATCH', json: b }), [keys.me]);

  const p = perfil.data;
  const sessoes = (campanhas.data ?? []).reduce((t, c) => t + (c.sessionCount ?? 0), 0);
  const prefSistemas = p?.preferences?.sistemas ?? [];
  const passos = [!!p?.displayName, prefSistemas.length > 0, (personagens.data?.length ?? 0) > 0, (campanhas.data?.length ?? 0) > 0];
  const completo = Math.round((passos.filter(Boolean).length / passos.length) * 100);
  const porLer = (notificacoes.data ?? []).filter((n) => !n.readAt).length;
  const nomeVisivel = p?.displayName || p?.username || '';

  const fechar = () => setEditar(null);

  return (
    <Screen divisor={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, gap: spacing.m }}>
        <View style={{ alignItems: 'center', gap: spacing.xs, marginTop: spacing.l }}>
          <ArcCard star showName={false} title={nomeVisivel || '?'} width={110} />
          <Text tone="marca" accessibilityRole="header" align="center" style={{ fontFamily: fonts.goticaSemiBold, fontSize: 40 }} numberOfLines={1}>{nomeVisivel}</Text>
          {p ? <Text variant="legenda" tone="secundario">@{p.username} · Jogador desde {new Date(p.createdAt).getFullYear()}</Text> : null}
        </View>

        <View style={{ gap: spacing.xxs }} accessible accessibilityLabel={`Perfil completo a ${completo} por cento`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="corpo/s">Perfil completo</Text>
            <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{completo}%</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.superficie.campo, overflow: 'hidden' }}>
            <View style={{ width: `${completo}%`, height: '100%', backgroundColor: colors.superficie.marca }} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <Estatistica valor={campanhas.data?.length ?? '–'} rotulo="Campanhas" />
          <Estatistica valor={personagens.data?.length ?? '–'} rotulo="Personagens" />
          <Estatistica valor={campanhas.data ? sessoes : '–'} rotulo="Sessões" />
        </View>

        <View>
          <ListRow title="Editar perfil" chevron onPress={() => { setNome(p?.displayName ?? ''); setEditar('nome'); }} />
          <ListRow title="Sistemas de jogo" chevron metaTone="secundario"
            meta={prefSistemas.length ? `${prefSistemas[0]}${prefSistemas.length > 1 ? ` +${prefSistemas.length - 1}` : ''}` : undefined}
            onPress={() => { setSistemas(prefSistemas); setEditar('sistemas'); }} />
          <ListRow title="Notificações" chevron meta={porLer ? `${porLer} por ler` : undefined} onPress={() => router.push('/perfil/notificacoes')} />
          <ListRow title="Ligar extensão" metaTone="secundario" meta="Relógio e TV em breve" />
          <ListRow title="Definições" chevron onPress={() => setEditar('definicoes')} />
        </View>

        <Button label="Terminar sessão" variant="perigo" size="m" onPress={logout} />
      </ScrollView>

      <Sheet visible={editar === 'nome'} title="Editar perfil" onClose={fechar}>
        <TextField label="Nome a mostrar" placeholder={p?.username} value={nome} onChangeText={setNome} maxLength={64} />
        <Button label="Guardar" size="m" disabled={!nome.trim()} loading={guardar.isPending}
          onPress={() => guardar.mutate({ displayName: nome.trim() }, { onSuccess: fechar })} />
      </Sheet>

      <Sheet visible={editar === 'sistemas'} title="Sistemas de jogo" onClose={fechar}>
        <Text variant="corpo/s" tone="secundario" align="center">Escolhe os sistemas que jogas. Aparecem primeiro quando crias campanhas.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: 'center' }}>
          {SISTEMAS.filter((s) => s.nome !== 'Sistema próprio').map((s) => (
            <Chip key={s.nome} label={s.nome} active={sistemas.includes(s.nome)}
              onPress={() => setSistemas((x) => (x.includes(s.nome) ? x.filter((y) => y !== s.nome) : [...x, s.nome]))} />
          ))}
        </View>
        <Button label="Guardar" size="m" loading={guardar.isPending} onPress={() => guardar.mutate({ preferences: { sistemas } }, { onSuccess: fechar })} />
      </Sheet>

      <Sheet visible={editar === 'definicoes'} title="Definições" onClose={fechar}>
        <ListRow title="Tema" subtitle="Escuro para a mesa, claro para ler de dia" meta={tema === 'escuro' ? 'Escuro' : 'Claro'}
          onPress={() => {
            const novo = tema === 'escuro' ? 'claro' : 'escuro';
            setTheme(novo);
            guardar.mutate({ preferences: { tema: novo } });
          }} />
        <ListRow title="Conta" subtitle={p?.email} />
        <Button label="Fechar" variant="contorno" size="m" onPress={fechar} />
      </Sheet>
    </Screen>
  );
}
