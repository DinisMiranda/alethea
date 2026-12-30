import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LogOut, Pencil } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Confirmar } from '@/components/Confirmar';
import { CombateCartao } from '@/components/combate/CombateCartao';
import { Atalhos } from '@/components/campanha/Atalhos';
import { Convite } from '@/components/campanha/ConviteSecao';
import { DiarioSecao } from '@/components/campanha/DiarioSecao';
import { GuiaSecao, NotasSecao, ParaTiSecao, ReferenciasSecao, RegrasCasaSecao } from '@/components/campanha/JogoSecoes';
import { MesaSecao } from '@/components/campanha/MesaSecao';
import { Prontidao } from '@/components/campanha/Prontidao';
import { ProximaSessaoSecao } from '@/components/campanha/ProximaSessaoSecao';
import { Secao } from '@/components/campanha/Secao';
import { SessaoZeroSecao } from '@/components/campanha/SessaoZeroSecao';
import { Button, Header, IconButton, ListRow, Rotulo, Screen, Segmented, Text } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { estadoFichas, itensSessaoZero, progressoSessaoZero, proximaSessao, quando } from '@/lib/campanha';
import { useApiMutation, useCampaign, useCampaignCharacters, useNotes, useSessions } from '@/lib/queries';
import { useSeguirCombate } from '@/lib/useCombate';
import { ESTADO_CAMPANHA, PAPEL, sistemaDe } from '@/lib/sistemas';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import type { CampaignDetail } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

type Aba = 'mesa' | 'jogo';

/** Página da campanha "pronta a jogar" (S6) e, logo a seguir à criação, o passo dos convites (C4). */
export default function Campanha() {
  const { colors } = useTheme();
  const { id, novo } = useLocalSearchParams<{ id: string; novo?: string }>();
  const { data: c, isLoading, isError, refetch } = useCampaign(id);

  if (isLoading || !c) {
    return (
      <Screen>
        <Header title="Campanha" back />
        {isError ? (
          <View style={{ gap: spacing.s }}>
            <Text tone="secundario">Não foi possível abrir esta campanha.</Text>
            <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => refetch()} />
          </View>
        ) : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }
  return novo ? <Convidar campanha={c} /> : <ProntaAJogar campanha={c} />;
}

/** C4 · Convidar jogadores (passo 3 da criação). */
function Convidar({ campanha: c }: { campanha: CampaignDetail }) {
  const me = useAuth((s) => s.user);
  return (
    <Screen largura="texto">
      <Header title="Convidar jogadores" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <Rotulo>Passo 3 de 3 · Convites</Rotulo>
        <Convite campanha={c} mestre={c.role === 'mestre'} />
        <View>
          <Rotulo>Na mesa · {c.members.length}</Rotulo>
          {c.members.map((m) => (
            <ListRow key={m.userId} title={m.userId === me?.id ? 'Tu' : (m.username ?? 'Jogador')} subtitle={PAPEL[m.role]}
              meta={m.role === 'mestre' ? 'Criador' : 'Aceite'} />
          ))}
        </View>
        <Button label="Concluir" size="m" onPress={() => router.replace(`/campanhas/${c.id}`)} />
      </ScrollView>
    </Screen>
  );
}

function ProntaAJogar({ campanha: c }: { campanha: CampaignDetail }) {
  const me = useAuth((s) => s.user);
  useSeguirCombate(c.id);
  const { compacto, classe } = useLayout();
  const largo = classe === 'largo';
  const [aba, setAba] = useState<Aba>('mesa');
  const [aSair, setASair] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const posicoes = useRef<Record<string, number>>({});
  const colunaY = useRef(0);

  const sessoes = useSessions(c.id);
  const fichas = useCampaignCharacters(c.id);
  const notas = useNotes();
  const sair = useApiMutation(() => api(`/campaigns/${c.id}/members/${me?.id}`, { method: 'DELETE' }), [['campaigns']]);

  const mestre = c.role === 'mestre';
  const sid = sistemaDe(c.system);
  const { sistema } = useCatalogoDaCampanha(c.id, c.system);
  const conhecido = sid !== 'proprio' || /pr[oó]prio/i.test(c.system);

  // Prontidão: sessão zero, fichas e próxima sessão.
  const sz = progressoSessaoZero(itensSessaoZero(sistema), c.sessaoZero);
  const f = estadoFichas(c.members, fichas.data ?? []);
  const proxima = proximaSessao(sessoes.data ?? []);
  const q = proxima ? quando(proxima.scheduledAt) : null;
  const marcas = [
    { id: 'sessaoZero', rotulo: 'Sessão zero', valor: `${sz.feitos} de ${sz.total}`, feito: sz.feitos === sz.total, lido: `Sessão zero ${sz.feitos} de ${sz.total}` },
    { id: 'mesa', rotulo: 'Fichas', valor: fichas.isLoading ? '…' : f.total ? `${f.prontas} de ${f.total}` : 'Nenhuma', feito: f.total > 0 && f.prontas === f.total, lido: f.total ? `Fichas ${f.prontas} de ${f.total}` : 'Ainda sem jogadores' },
    { id: 'proxima', rotulo: 'Próxima', valor: q ? q.curto : 'Por marcar', feito: !!q, lido: q ? `Próxima sessão ${q.dia}` : 'Próxima sessão por marcar' },
  ];
  const registar = useCallback((id: string, y: number) => { posicoes.current[id] = y; }, []);
  const ir = (id: string) => {
    if (!largo) setAba('mesa');
    // Espera pelo render da aba antes de deslizar.
    setTimeout(() => scroll.current?.scrollTo({ y: colunaY.current + (posicoes.current[id] ?? 0) - spacing.s, animated: true }), 0);
  };

  const mesa = (
    <View style={{ gap: spacing.xl }}>
      <ProximaSessaoSecao campaignId={c.id} sessoes={sessoes.data ?? []} membros={c.members} eu={me?.id} mestre={mestre} onLayout={(y) => registar('proxima', y)} />
      <SessaoZeroSecao campanha={c} sistema={sistema} mestre={mestre} onLayout={(y) => registar('sessaoZero', y)} />
      <MesaSecao campaignId={c.id} sistema={conhecido ? sistema.nome : c.system} membros={c.members} fichas={fichas.data ?? []} eu={me?.id} onLayout={(y) => registar('mesa', y)} />
      <Secao titulo="Convite"><Convite campanha={c} mestre={mestre} /></Secao>
      <DiarioSecao campaignId={c.id} sessoes={sessoes.data ?? []} mestre={mestre} />
      <NotasSecao campaignId={c.id} nome={c.name} notas={notas.data ?? []} />
      {mestre ? <ListRow title="Ligar à TV" subtitle="O combate e os dados num ecrã grande" chevron onPress={() => router.push({ pathname: '/campanhas/tv', params: { id: c.id } })} /> : null}
      {!mestre ? (
        <ListRow title="Sair da campanha" titleTone="perigo" onPress={() => setASair(true)} />
      ) : null}
    </View>
  );
  const jogo = (
    <View style={{ gap: spacing.xl }}>
      <GuiaSecao sistema={sistema} conhecido={conhecido} onPersonalizar={mestre ? () => router.push({ pathname: '/campanhas/personalizar', params: { id: c.id } }) : undefined} />
      {conhecido ? <ParaTiSecao sistema={sistema} mestre={mestre} /> : null}
      <RegrasCasaSecao campanha={c} mestre={mestre} />
      {conhecido ? <ReferenciasSecao sistema={sistema} compacto={compacto} /> : null}
    </View>
  );

  return (
    <Screen>
      <Header title={c.name} back right={mestre ? (
        <IconButton Icon={Pencil} label="Editar campanha" onPress={() => router.push({ pathname: '/campanhas/editar', params: { id: c.id } })} />
      ) : undefined} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.xxs }}>
          <Rotulo>{`${c.system} · ${ESTADO_CAMPANHA[c.status]}`}</Rotulo>
          {c.description ? <Text variant="corpo/s" tone="secundario">{c.description}</Text> : null}
        </View>
        <Atalhos campaignId={c.id} sistema={conhecido ? sistema.nome : c.system} mestre={mestre} ficha={fichas.data && me ? f.de(me.id) ?? null : undefined} onMesa={() => ir('mesa')} />
        <CombateCartao campaignId={c.id} mestre={mestre} />
        <Prontidao marcas={marcas} onIr={ir} />
        {largo ? (
          <View style={{ flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' }} onLayout={(e) => { colunaY.current = e.nativeEvent.layout.y; }}>
            <View style={{ flex: 3 }}>{mesa}</View>
            <View style={{ flex: 2 }}>{jogo}</View>
          </View>
        ) : (
          <>
            <Segmented<Aba> variant="contido" papel="tabs" label="Secções da campanha" value={aba} onChange={setAba}
              options={[{ value: 'mesa', label: 'A mesa' }, { value: 'jogo', label: 'O jogo' }]} />
            <View onLayout={(e) => { colunaY.current = e.nativeEvent.layout.y; }}>{aba === 'mesa' ? mesa : jogo}</View>
          </>
        )}
      </ScrollView>
      {aSair ? (
        <Confirmar Icon={LogOut} titulo="Sair da campanha?" texto="A tua ficha continua contigo. Para voltares, precisas outra vez do código." acao="Sair da campanha"
          aCorrer={sair.isPending} erro={erroDe(sair.error)} onClose={() => { setASair(false); sair.reset(); }}
          onConfirmar={() => sair.mutate(undefined, { onSuccess: () => router.replace('/campanhas') })} />
      ) : null}
    </Screen>
  );
}
