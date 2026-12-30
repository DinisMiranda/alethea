import { useState, type ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { spacing } from '@alethea/tokens';
import { LARGURA, LARGURA_RAIL } from '@/lib/layout';
import { ArcCard } from '@/components/ArcCard';
import { BordasDesvanecidas } from '@/components/BordasDesvanecidas';
import { CampanhaArco } from '@/components/CampanhaArco';
import { Carrossel } from '@/components/Carrossel';
import { EntrarComCodigo } from '@/components/EntrarComCodigo';
import { NotaSessaoCard } from '@/components/NotaSessaoCard';
import { ProximaSessaoCard } from '@/components/ProximaSessaoCard';
import { Button, Divisor, LogoHorizontal, Screen, Text } from '@/components/ui';
import { grelhaHome, HOME, notasPorCampanha, proximaDaMesa } from '@/lib/home';
import { useCampaigns, useCharacters, useNotes, useSessionsDe } from '@/lib/queries';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

const CENTRAR = 'Toca para pôr ao centro';

/** No telemóvel os carrosséis vão até às bordas do ecrã (por baixo do padding do Screen); nas colunas do PC ficam dentro. */
const Sangrado = ({ children, ativo }: { children: ReactNode; ativo: boolean }) => (
  <View style={{ marginHorizontal: ativo ? -spacing.margemLateral : 0 }}>{children}</View>
);

const Titulo = ({ children }: { children: string }) => (
  <Text variant="titulo/m" align="center" accessibilityRole="header">{children}</Text>
);

const Vazio = ({ children }: { children: string }) => <Text variant="corpo/s" tone="secundario" align="center">{children}</Text>;

const Falhou = ({ texto, onTentar }: { texto: string; onTentar: () => void }) => (
  <View style={{ alignItems: 'center' }}><Vazio>{texto}</Vazio><Ligacao label="Tentar outra vez" onPress={onTentar} /></View>
);

/** Link em maiúsculas por baixo das campanhas e das personagens. */
function Ligacao({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Text variant="rotulo" tone="marca">{label}</Text>
    </Pressable>
  );
}

/** Dois links nas pontas de uma fila (com a largura dela, fora do telemóvel). */
function Ligacoes({ largura, children }: { largura?: number; children: ReactNode }) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between' }, largura ? { width: largura, alignSelf: 'center' } : { marginHorizontal: spacing.l - spacing.margemLateral }]}>
      {children}
    </View>
  );
}

/** Brilho dourado no topo do ecrã (o fundo do Drafts3). */
function Brilho({ largura }: { largura: number }) {
  const { colors } = useTheme();
  return (
    <Svg pointerEvents="none" width={largura} height={230} style={{ position: 'absolute', top: 0, left: -spacing.margemLateral }}>
      <Defs>
        <RadialGradient id="brilhoHome" cx="50%" cy="0%" rx="50%" ry="100%">
          <Stop offset="0" stopColor={colors.borda.marca} stopOpacity={0.16} />
          <Stop offset="1" stopColor={colors.borda.marca} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={largura / 2} cy={0} rx={largura / 2} ry={230} fill="url(#brilhoHome)" />
    </Svg>
  );
}

/** HOME (Drafts3, 895:3233): campanhas em arco com a última nota de cada uma por baixo, e as personagens. */
export default function Inicio() {
  const { colors } = useTheme();
  const { classe, width, rail } = useLayout();
  const campanhas = useCampaigns();
  const personagens = useCharacters();
  const notas = useNotes();
  const ultimas = notasPorCampanha(notas.data);
  const proxima = proximaDaMesa(campanhas.data, useSessionsDe((campanhas.data ?? []).map((c) => c.id)));
  const [codigo, setCodigo] = useState(false);
  // A campanha ao centro guarda-se pelo id: se a lista mudar (entrar ou sair de uma), não salta para outra.
  const [ativaId, setAtivaId] = useState<string | null>(null);
  const ativa = Math.max(0, campanhas.data?.findIndex((c) => c.id === ativaId) ?? 0);
  const setAtiva = (i: number) => setAtivaId(campanhas.data?.[i]?.id ?? null);
  const compacto = classe === 'compacto';
  // Telemóvel: carrosséis como no Drafts3; o arco tem 289 a 402 px e os vizinhos espreitam dos lados.
  // iPad e PC: uma coluna centrada (como os outros ecrãs) com os arcos em grelha, tudo à vista.
  // A largura real do conteúdo mede-se (barras de deslocamento, margens seguras do iPhone em paisagem);
  // até à primeira medida, estima-se a partir da janela.
  const [medida, setMedida] = useState(0);
  const aoMedir = (e: LayoutChangeEvent) => setMedida(Math.floor(e.nativeEvent.layout.width));
  const conteudo = medida || (compacto ? width : Math.min(width - (rail ? LARGURA_RAIL : 0), LARGURA.lista)) - spacing.margemLateral * 2;
  const coluna = conteudo + spacing.margemLateral * 2;
  const grelha = grelhaHome(conteudo, campanhas.data?.length ?? 0, personagens.data?.length ?? 0);
  const emGrelha = !compacto && grelha.colunas > 1;
  const larguraArco = emGrelha ? grelha.arco : Math.min(289, Math.round(coluna * 0.72));
  const larguraNota = emGrelha ? grelha.nota : Math.round(larguraArco * (284 / 289));
  const abrirNota = (id: string) => {
    const nota = ultimas.get(id);
    router.push(nota ? `/notas/${nota.id}` : `/notas/nova?campanha=${id}`);
  };

  const carrosselCampanhas = campanhas.data ? (
    <Sangrado ativo={compacto}>
      <View style={{ gap: spacing.s }}>
        <Carrossel label="As tuas campanhas" dados={campanhas.data} largura={larguraArco} espaco={spacing.s} chave={(c) => c.id}
          indice={ativa} aoMudar={setAtiva}
          render={(c, { ativo, centrar }) => (
            <CampanhaArco nome={c.name} sistema={c.system} capaUrl={c.coverUrl} largura={larguraArco}
              accessibilityHint={ativo ? undefined : CENTRAR}
              onPress={ativo ? () => router.navigate(`/campanhas/${c.id}`) : centrar} />
          )} />
        <Carrossel label="Notas da última sessão de cada campanha" dados={campanhas.data} largura={larguraNota} espaco={spacing.l} chave={(c) => c.id}
          indice={ativa} aoMudar={setAtiva}
          render={(c, { ativo, centrar }) => (
            <NotaSessaoCard nota={ultimas.get(c.id) ?? null} campanha={c.name} largura={larguraNota}
              onPress={ativo ? () => abrirNota(c.id) : centrar} accessibilityHint={ativo ? undefined : CENTRAR} />
          )} />
      </View>
    </Sangrado>
  ) : null;

  // Cada arco com a sua nota por baixo; 1 ou 2 campanhas ficam centradas.
  const colunasVisiveis = Math.min(grelha.colunas, grelha.campanhas);
  const larguraGrelha = colunasVisiveis * larguraArco + (colunasVisiveis - 1) * spacing.l;
  const grelhaCampanhas = (
    <View accessibilityRole="list" accessibilityLabel="As tuas campanhas" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.l, rowGap: spacing.xl, width: larguraGrelha, alignSelf: 'center' }}>
      {campanhas.data?.slice(0, grelha.campanhas).map((c) => (
        <View key={c.id} style={{ alignItems: 'center', gap: spacing.s }}>
          <CampanhaArco nome={c.name} sistema={c.system} capaUrl={c.coverUrl} largura={larguraArco} onPress={() => router.navigate(`/campanhas/${c.id}`)} />
          <NotaSessaoCard nota={ultimas.get(c.id) ?? null} campanha={c.name} largura={larguraNota} onPress={() => abrirNota(c.id)} />
        </View>
      ))}
    </View>
  );

  const blocoCampanhas = (
    <View style={{ gap: spacing.s }}>
      <Titulo>Campanhas</Titulo>
      {campanhas.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : campanhas.data?.length ? (
        emGrelha ? grelhaCampanhas : carrosselCampanhas
      ) : (
        campanhas.isError && !campanhas.data ? <Falhou texto="Não foi possível carregar as campanhas." onTentar={() => campanhas.refetch()} /> : (
          <View style={{ gap: spacing.xs, width: '100%', maxWidth: LARGURA.texto, alignSelf: 'center' }}>
            <Vazio>O mestre deu-te um código? Entra na mesa. Se vais ser tu a contar a história, cria a campanha.</Vazio>
            <Button label="Entrar com código" size="m" onPress={() => setCodigo(true)} />
            <Button label="Criar campanha" variant="contorno" size="m" onPress={() => router.push('/campanhas/criar')} />
          </View>
        )
      )}
      {campanhas.data?.length ? (
        <Ligacoes largura={compacto ? undefined : Math.max(320, larguraGrelha)}>
          <Ligacao label="Nova campanha" onPress={() => router.push('/campanhas/criar')} />
          <Ligacao label="Ver todas" onPress={() => router.navigate('/campanhas')} />
        </Ligacoes>
      ) : null}
    </View>
  );

  const np = grelha.personagens;
  const larguraFila = np * HOME.personagem + (np - 1) * spacing.l;
  const abrirPersonagem = (id: string) => router.navigate(`/personagens/${id}`);
  const blocoPersonagens = (
    <View style={{ gap: spacing.xs }}>
      <Titulo>Personagens</Titulo>
      {personagens.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : personagens.isError && !personagens.data ? (
        <Falhou texto="Não foi possível carregar as personagens." onTentar={() => personagens.refetch()} />
      ) : !personagens.data?.length ? (
        <Vazio>Ainda não tens personagens.</Vazio>
      ) : compacto ? (
        <Sangrado ativo>
          <View>
            <FlatList
              horizontal
              accessibilityLabel="As tuas personagens"
              data={personagens.data}
              keyExtractor={(c) => c.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.l, paddingHorizontal: spacing.l }}
              renderItem={({ item }) => (
                <ArcCard title={item.name} imageUrl={item.avatarUrl} width={110} star nameVariant="corpo/l" onPress={() => abrirPersonagem(item.id)} />
              )}
            />
            <BordasDesvanecidas largura={spacing.l} />
          </View>
        </Sangrado>
      ) : (
        <View accessibilityRole="list" accessibilityLabel="As tuas personagens" style={{ flexDirection: 'row', gap: spacing.l, alignSelf: 'center' }}>
          {personagens.data.slice(0, np).map((item) => (
            <ArcCard key={item.id} title={item.name} imageUrl={item.avatarUrl} width={HOME.personagem} star nameVariant="corpo/l" onPress={() => abrirPersonagem(item.id)} />
          ))}
        </View>
      )}
      <Ligacoes largura={compacto ? undefined : Math.max(320, larguraFila)}>
        <Ligacao label="Nova personagem" onPress={() => router.push('/personagens/nova')} />
        <Ligacao label="Ver todas" onPress={() => router.navigate('/personagens')} />
      </Ligacoes>
    </View>
  );

  return (
    <Screen scroll largura="lista">
      <Brilho largura={coluna} />
      <View onLayout={aoMedir} style={{ alignItems: 'center', marginTop: spacing.l }}>
        <LogoHorizontal height={32} />
      </View>

      {compacto ? (
        <View style={{ gap: spacing.xs, marginTop: spacing.l }}>
          {proxima ? <View style={{ marginBottom: spacing.s }}><ProximaSessaoCard proxima={proxima} /></View> : null}
          {blocoCampanhas}
          <View style={{ alignItems: 'center', marginTop: spacing.xs }}><Divisor /></View>
          {blocoPersonagens}
        </View>
      ) : (
        // iPad e PC: o corpo centra-se na vertical quando sobra altura (sem metade do ecrã vazia).
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.xxl }}>
          {proxima ? <View style={{ width: '100%', maxWidth: LARGURA.texto, alignSelf: 'center' }}><ProximaSessaoCard proxima={proxima} /></View> : null}
          {blocoCampanhas}
          <View style={{ alignItems: 'center' }}><Divisor /></View>
          {blocoPersonagens}
        </View>
      )}
      <EntrarComCodigo visible={codigo} onClose={() => setCodigo(false)} />
    </Screen>
  );
}
