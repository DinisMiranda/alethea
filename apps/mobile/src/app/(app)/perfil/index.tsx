import { ScrollView, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { fonts, radius, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { BarraProgresso, ListRow, Screen, Text } from '@/components/ui';
import { porLer } from '@/lib/home';
import { useCampaigns, useCharacters, useNotifications, useProfile } from '@/lib/queries';
import { useTheme } from '@/theme';

function Estatistica({ valor, rotulo }: { valor: number | string; rotulo: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${valor} ${rotulo}`} style={{ flex: 1, backgroundColor: colors.superficie.cartao, borderRadius: radius.m, paddingVertical: spacing.s, alignItems: 'center', gap: 2 }}>
      <Text variant="titulo/m" tone="marca">{valor}</Text>
      <Text variant="corpo/s" tone="marca">{rotulo}</Text>
    </View>
  );
}

/** P1 · Perfil: identidade, progresso do perfil, números da mesa e atalhos para os ecrãs de definições. */
export default function Perfil() {
  const perfil = useProfile();
  const campanhas = useCampaigns();
  const personagens = useCharacters();
  const avisos = useNotifications();

  const p = perfil.data;
  const sessoes = (campanhas.data ?? []).reduce((t, c) => t + (c.sessionCount ?? 0), 0);
  const prefSistemas = p?.preferences?.sistemas ?? [];
  const passos: { feito: boolean; falta: string; ir: Href }[] = [
    { feito: !!p?.displayName, falta: 'Escolher o nome a mostrar', ir: '/perfil/editar' },
    { feito: !!p?.preferences?.bio, falta: 'Escrever sobre ti', ir: '/perfil/editar' },
    { feito: prefSistemas.length > 0, falta: 'Dizer que sistemas jogas', ir: '/perfil/sistemas' },
    { feito: (personagens.data?.length ?? 0) > 0, falta: 'Criar uma personagem', ir: '/personagens/nova' },
    { feito: (campanhas.data?.length ?? 0) > 0, falta: 'Entrar numa campanha', ir: '/campanhas' },
  ];
  const completo = Math.round((passos.filter((x) => x.feito).length / passos.length) * 100);
  const proximo = p && personagens.data && campanhas.data ? passos.find((x) => !x.feito) : undefined;
  const naoLidos = porLer(avisos.data);
  const nomeVisivel = p?.displayName || p?.username || '';

  return (
    <Screen largura="texto" divisor={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, gap: spacing.m }}>
        <View style={{ alignItems: 'center', gap: spacing.xs, marginTop: spacing.l }}>
          <ArcCard star showName={false} title={nomeVisivel || '?'} imageUrl={p?.preferences?.avatar} width={110} />
          <Text variant="nome/l" tone="marca" accessibilityRole="header" align="center" numberOfLines={1}>{nomeVisivel}</Text>
          {p ? <Text variant="legenda" tone="secundario">@{p.username} · Jogador desde {new Date(p.createdAt).getFullYear()}</Text> : null}
          {p?.preferences?.bio ? <Text variant="corpo/s" tone="secundario" align="center">{p.preferences.bio}</Text> : null}
        </View>

        {/* Só enquanto falta alguma coisa, e com o passo seguinte a um toque. */}
        {proximo ? (
          <View style={{ gap: spacing.xxs }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="corpo/s">Perfil completo</Text>
              <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{completo}%</Text>
            </View>
            <BarraProgresso atual={completo} maximo={100} label="Perfil completo" />
            <ListRow title={proximo.falta} chevron onPress={() => router.push(proximo.ir)} />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <Estatistica valor={campanhas.data?.length ?? '–'} rotulo="Campanhas" />
          <Estatistica valor={personagens.data?.length ?? '–'} rotulo="Personagens" />
          <Estatistica valor={campanhas.data ? sessoes : '–'} rotulo="Sessões" />
        </View>

        <View>
          <ListRow title="Editar perfil" chevron onPress={() => router.push('/perfil/editar')} />
          <ListRow title="Sistemas de jogo" chevron metaTone="secundario"
            meta={prefSistemas.length ? `${prefSistemas[0]}${prefSistemas.length > 1 ? ` +${prefSistemas.length - 1}` : ''}` : undefined}
            onPress={() => router.push('/perfil/sistemas')} />
          <ListRow title="Avisos" chevron meta={naoLidos ? `${naoLidos} por ler` : undefined} onPress={() => router.push('/perfil/avisos')} />
          <ListRow title="Notificações" chevron onPress={() => router.push('/perfil/notificacoes')} />
          <ListRow title="Ligar à TV" subtitle="O combate e os dados num ecrã grande" chevron onPress={() => router.push('/campanhas/tv')} />
          <ListRow title="Ligar o relógio" emBreve />
          <ListRow title="Definições" chevron onPress={() => router.push('/perfil/definicoes')} />
        </View>
      </ScrollView>
    </Screen>
  );
}
