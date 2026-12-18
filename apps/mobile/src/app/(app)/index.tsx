import { useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { spacing } from '@alethea/tokens';
import { LARGURA_RAIL } from '@/lib/layout';
import { ArcCard } from '@/components/ArcCard';
import { BordasDesvanecidas } from '@/components/BordasDesvanecidas';
import { CampanhaArco } from '@/components/CampanhaArco';
import { Carrossel } from '@/components/Carrossel';
import { NotaSessaoCard } from '@/components/NotaSessaoCard';
import { Divisor, LogoHorizontal, Screen, Text } from '@/components/ui';
import { notasPorCampanha } from '@/lib/home';
import { useCampaigns, useCharacters, useNotes } from '@/lib/queries';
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

/** Link em maiúsculas por baixo da fila de personagens. */
function Ligacao({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Text variant="rotulo" tone="marca">{label}</Text>
    </Pressable>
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
  // A campanha ao centro guarda-se pelo id: se a lista mudar (entrar ou sair de uma), não salta para outra.
  const [ativaId, setAtivaId] = useState<string | null>(null);
  const ativa = Math.max(0, campanhas.data?.findIndex((c) => c.id === ativaId) ?? 0);
  const setAtiva = (i: number) => setAtivaId(campanhas.data?.[i]?.id ?? null);
  const largo = classe === 'largo';
  // No telemóvel de 402 px o arco tem 289 (o do Figma), e os vizinhos espreitam ~46 px de cada lado.
  const coluna = largo ? width / 2 : width;
  const larguraArco = Math.min(289, Math.round(coluna * 0.72));
  const larguraNota = Math.round(larguraArco * (284 / 289));

  const blocoCampanhas = (
    <View style={{ gap: spacing.s }}>
      <Titulo>Campanhas</Titulo>
      {campanhas.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : campanhas.data?.length ? (
        <Sangrado ativo={!largo}>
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
              render={(c, { ativo, centrar }) => {
                const nota = ultimas.get(c.id) ?? null;
                const abrir = () => router.push(nota ? `/notas/${nota.id}` : `/notas/nova?campanha=${c.id}`);
                return <NotaSessaoCard nota={nota} campanha={c.name} largura={larguraNota} onPress={ativo ? abrir : centrar} accessibilityHint={ativo ? undefined : CENTRAR} />;
              }} />
          </View>
        </Sangrado>
      ) : (
        <Vazio>{campanhas.isError ? 'Não foi possível carregar as campanhas.' : 'Ainda não estás em nenhuma campanha.'}</Vazio>
      )}
    </View>
  );

  const blocoPersonagens = (
    <View style={{ gap: spacing.xs }}>
      <Titulo>Personagens</Titulo>
      {personagens.isLoading ? <ActivityIndicator color={colors.icone.marca} /> : personagens.isError ? (
        <Vazio>Não foi possível carregar as personagens.</Vazio>
      ) : personagens.data?.length ? (
        <Sangrado ativo={!largo}>
          <View>
            <FlatList
              horizontal
              accessibilityLabel="As tuas personagens"
              data={personagens.data}
              keyExtractor={(c) => c.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.l, paddingHorizontal: spacing.l }}
              renderItem={({ item }) => (
                <ArcCard title={item.name} imageUrl={item.avatarUrl} width={110} star showName={false} onPress={() => router.navigate(`/personagens/${item.id}`)} />
              )}
            />
            <BordasDesvanecidas largura={spacing.l} />
          </View>
        </Sangrado>
      ) : (
        <Vazio>Ainda não tens personagens.</Vazio>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: largo ? 0 : spacing.l - spacing.margemLateral }}>
        <Ligacao label="Nova personagem" onPress={() => router.push('/personagens/nova')} />
        <Ligacao label="Ver todos" onPress={() => router.navigate('/personagens')} />
      </View>
    </View>
  );

  return (
    <Screen scroll largura="total">
      <Brilho largura={width - (rail ? LARGURA_RAIL : 0)} />
      <View style={{ alignItems: 'center', marginTop: spacing.l }}>
        <LogoHorizontal height={32} />
      </View>

      {largo ? (
        // PC e iPad em paisagem: duas colunas, as campanhas e as notas à esquerda, as personagens à direita.
        <View style={{ flexDirection: 'row', gap: spacing.xl, marginTop: spacing.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, overflow: 'hidden' }}>{blocoCampanhas}</View>
          <View style={{ flex: 1, overflow: 'hidden' }}>{blocoPersonagens}</View>
        </View>
      ) : (
        <View style={{ gap: spacing.xs, marginTop: spacing.l }}>
          {blocoCampanhas}
          <View style={{ alignItems: 'center', marginTop: spacing.xs }}><Divisor /></View>
          {blocoPersonagens}
        </View>
      )}
    </Screen>
  );
}
