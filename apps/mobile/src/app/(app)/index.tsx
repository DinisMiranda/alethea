import type { ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Plus } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { CampanhaArco } from '@/components/CampanhaArco';
import { Carrossel } from '@/components/Carrossel';
import { NotaCard } from '@/components/NotaCard';
import { Divisor, IconButton, LogoHorizontal, Screen, Text } from '@/components/ui';
import { notaDaUltimaSessao, porLer } from '@/lib/home';
import { useCampaigns, useCharacters, useNotes, useNotifications } from '@/lib/queries';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

/** Título de bloco com ação opcional à direita ("Ver todos"). */
function Bloco({ titulo, acao, children }: { titulo: string; acao?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 44 }}>
        <Text variant="titulo/l" align="center" accessibilityRole="header">{titulo}</Text>
        {acao ? (
          <Pressable accessibilityRole="link" onPress={acao.onPress} hitSlop={8} style={{ position: 'absolute', right: 0, minHeight: 44, justifyContent: 'center' }}>
            <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{acao.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const Vazio = ({ children }: { children: string }) => <Text variant="corpo/s" tone="secundario" align="center">{children}</Text>;

/** Botão "Nova personagem" no fim da fila de arcos. */
function NovaPersonagem({ largura }: { largura: number }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Nova personagem" onPress={() => router.push('/personagens/nova')}
      style={({ pressed }) => ({ width: largura, alignItems: 'center', gap: spacing.xs, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: largura, height: Math.round(largura / 0.78), borderTopLeftRadius: largura / 2, borderTopRightRadius: largura / 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center' }}>
        <Plus size={28} color={colors.icone.marca} />
      </View>
      <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>Nova</Text>
    </Pressable>
  );
}

/** HOME (Drafts3, variante D): campanhas em arco largo, a nota da última sessão e as personagens. */
export default function Inicio() {
  const { colors } = useTheme();
  const { classe, width } = useLayout();
  const campanhas = useCampaigns();
  const personagens = useCharacters();
  const notas = useNotes();
  const avisos = useNotifications();
  const nota = notaDaUltimaSessao(notas.data);
  const nomeCampanha = (id: string | null) => campanhas.data?.find((c) => c.id === id)?.name;
  const naoLidos = porLer(avisos.data);
  const largo = classe === 'largo';
  const larguraArco = Math.min(289, (largo ? width / 2 : width) - spacing.l * 2 - 40);

  const blocoCampanhas = (
    <Bloco titulo="Campanhas" acao={{ label: 'Ver todas', onPress: () => router.navigate('/campanhas') }}>
      {campanhas.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : campanhas.data?.length ? (
        <Carrossel label="As tuas campanhas" dados={campanhas.data} largura={larguraArco} chave={(c) => c.id}
          render={(c) => <CampanhaArco nome={c.name} sistema={c.system} capaUrl={c.coverUrl} largura={larguraArco} onPress={() => router.navigate(`/campanhas/${c.id}`)} />} />
      ) : (
        <Vazio>{campanhas.isError ? 'Não foi possível carregar as campanhas.' : 'Ainda não estás em nenhuma campanha.'}</Vazio>
      )}
    </Bloco>
  );

  const blocoNota = nota ? (
    <Bloco titulo="Última sessão">
      <NotaCard nota={nota} campanha={nomeCampanha(nota.campaignId)} linhas={3} />
    </Bloco>
  ) : null;

  const blocoPersonagens = (
    <Bloco titulo="Personagens" acao={{ label: 'Ver todos', onPress: () => router.navigate('/personagens') }}>
      {personagens.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : personagens.isError ? (
        <Vazio>Não foi possível carregar as personagens.</Vazio>
      ) : (
        <FlatList
          horizontal
          data={personagens.data ?? []}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.m, paddingHorizontal: spacing.xs }}
          renderItem={({ item }) => <ArcCard title={item.name} imageUrl={item.avatarUrl} width={110} onPress={() => router.navigate(`/personagens/${item.id}`)} />}
          ListFooterComponent={<NovaPersonagem largura={110} />}
        />
      )}
    </Bloco>
  );

  return (
    <Screen scroll largura="total">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.l, minHeight: 44 }}>
        <LogoHorizontal height={28} />
        <View style={{ position: 'absolute', right: 0 }}>
          <IconButton Icon={Bell} label={naoLidos ? `Avisos, ${naoLidos} por ler` : 'Avisos'} onPress={() => router.navigate('/perfil/avisos')} />
          {naoLidos ? <View pointerEvents="none" style={{ position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.superficie.destaque }} /> : null}
        </View>
      </View>

      {largo ? (
        // PC e iPad em paisagem: duas colunas, campanhas à esquerda; nota e personagens à direita.
        <View style={{ flexDirection: 'row', gap: spacing.xl, marginTop: spacing.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, overflow: 'hidden' }}>{blocoCampanhas}</View>
          <View style={{ flex: 1, gap: spacing.xl }}>{blocoNota}{blocoPersonagens}</View>
        </View>
      ) : (
        <View style={{ gap: spacing.l, marginTop: spacing.l }}>
          {blocoCampanhas}
          <View style={{ alignItems: 'center' }}><Divisor /></View>
          {blocoNota}
          {blocoPersonagens}
        </View>
      )}
    </Screen>
  );
}
