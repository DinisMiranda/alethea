import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { Dices, Flag, Tv, Undo2 } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { CombatenteSheet } from '@/components/combate/CombatenteSheet';
import { ListaCombatentes } from '@/components/combate/Combatentes';
import { ResumoCombateSheet } from '@/components/combate/ResumoSheet';
import { InimigoSheet } from '@/components/combate/InimigoSheet';
import { Confirmar } from '@/components/Confirmar';
import { Button, Header, IconButton, Rotulo, Screen, Text } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { aSeguir, fichasForaDoCombate, pedidoIniciativa, regraIniciativa, resumoCombate } from '@/lib/combate';
import { useMesa } from '@/lib/mesa';
import { resumirCombate } from '@/lib/resumoCombate';
import { useCampaign, useCampaignCharacters } from '@/lib/queries';
import type { Combate } from '@/lib/types';
import { useAbrirCombate, useCombate, useMudarCombate, useSeguirCombate } from '@/lib/useCombate';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import { useTheme } from '@/theme';

/** Mesa de combate (RF16): iniciativa, turnos, vida e condições, em tempo real. O mestre conduz, os jogadores acompanham. */
export default function CombateEcra() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campanha = useCampaign(id ?? '');
  const combate = useCombate(id ?? '');
  useSeguirCombate(id);
  const mestre = campanha.data?.role === 'mestre';
  const c = combate.data;
  // Vive aqui e não na Mesa, que desaparece quando o combate termina.
  const [rascunho, setRascunho] = useState<string | null>(null);

  return (
    <Screen largura="texto">
      <Header title={c?.estado === 'ativo' ? `Ronda ${c.ronda}` : 'Combate'} back right={mestre ? (
        <IconButton Icon={Tv} label="Ligar à TV" onPress={() => router.push({ pathname: '/campanhas/tv', params: { id } })} />
      ) : undefined} />
      {!campanha.data || c === undefined ? (
        campanha.isError || combate.isError ? (
          <View style={{ gap: spacing.s }}>
            <Text tone="secundario">{erroDe(combate.error) ?? 'Não foi possível abrir o combate.'}</Text>
            <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => { void campanha.refetch(); void combate.refetch(); }} />
          </View>
        ) : <ActivityIndicator color={colors.icone.marca} />
      ) : c ? <Mesa c={c} nome={campanha.data.name} sistema={campanha.data.system} mestre={mestre} onTerminado={setRascunho} />
        : <SemCombate campaignId={id} mestre={mestre} />}
      {rascunho && mestre ? <ResumoCombateSheet campaignId={id} rascunho={rascunho} onClose={() => setRascunho(null)} /> : null}
    </Screen>
  );
}

function SemCombate({ campaignId, mestre }: { campaignId: string; mestre: boolean }) {
  const fichas = useCampaignCharacters(campaignId);
  const abrir = useAbrirCombate(campaignId);
  if (!mestre) return <Text tone="secundario">Não há nenhum combate a decorrer. Quando o mestre abrir um, aparece aqui.</Text>;
  const n = fichas.data?.length ?? 0;
  return (
    <View style={{ gap: spacing.m }}>
      <Text tone="secundario">
        {n ? `${n === 1 ? 'A ficha da mesa entra' : `As ${n} fichas da mesa entram`} logo no combate. Depois juntas os inimigos e lanças a iniciativa.` : 'Ainda não há fichas nesta campanha. Podes abrir o combate e juntar os inimigos.'}
      </Text>
      {abrir.isError ? <Text variant="corpo/s" tone="perigo">{erroDe(abrir.error) ?? 'Não foi possível abrir o combate.'}</Text> : null}
      <Button label="Preparar combate" size="m" loading={abrir.isPending || fichas.isLoading} onPress={() => abrir.mutate((fichas.data ?? []).map((f) => f.id))} />
    </View>
  );
}

/** Não deixa o ecrã apagar enquanto a mesa está à vista. */
function EcraLigado() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

function Mesa({ c, nome, sistema: nomeSistema, mestre, onTerminado }: { c: Combate; nome: string; sistema: string; mestre: boolean; onTerminado: (rascunho: string | null) => void }) {
  const eu = useAuth((s) => s.user?.id);
  const focado = useIsFocused();
  const { sistema } = useCatalogoDaCampanha(c.campaignId, nomeSistema);
  const fichas = useCampaignCharacters(c.campaignId);
  const mudar = useMudarCombate(c.campaignId);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [inimigo, setInimigo] = useState(false);
  const [aTerminar, setATerminar] = useState(false);
  const terminar = useMudarCombate(c.campaignId);

  const aberto = c.combatentes.find((p) => p.id === abertoId);

  const ativo = c.estado === 'ativo';
  const faltam = mestre ? fichasForaDoCombate(c, fichas.data ?? []) : [];
  const lancada = c.combatentes.some((p) => p.iniciativa !== null);
  const seguinte = aSeguir(c);

  const passar = (direcao: 'avancar' | 'recuar') => mudar.mutate({ pedido: () => ({ caminho: '/turno', corpo: { direcao } }) });
  const lancar = () => mudar.mutate({ repetir: true, pedido: (x) => ({ caminho: '/iniciativa', corpo: pedidoIniciativa(sistema.id, x.combatentes, fichas.data ?? []) }) });
  const juntarFichas = () => mudar.mutate({
    repetir: true,
    pedido: (x) => {
      const novas = fichasForaDoCombate(x, fichas.data ?? []).slice(0, 20);
      return novas.length ? { caminho: '/combatentes', corpo: { combatentes: novas.map((f) => ({ characterId: f.id })) } } : null;
    },
  });

  return (
    <View style={{ flex: 1 }}>
      {focado ? <EcraLigado /> : null}
      <ScrollView contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <Rotulo accessibilityRole="text">{nome}</Rotulo>
        {ativo ? <Vez c={c} eu={eu} /> : (
          <Text variant="corpo/s" tone="secundario">
            {mestre ? `Junta quem entra no combate e lança a iniciativa (${regraIniciativa(sistema.id)}). Toca num combatente para o mudar.` : 'O mestre está a preparar o combate.'}
          </Text>
        )}
        {c.combatentes.length ? (
          <ListaCombatentes combate={c} eu={eu} podeAbrir={(p) => mestre || (p.ownerId === eu && typeof p.pvMaximo === 'number')} onAbrir={setAbertoId} />
        ) : <Text variant="corpo/s" tone="secundario">Ainda não há ninguém no combate.</Text>}
        {mestre ? (
          <View style={{ gap: spacing.s }}>
            <Button label="+ Inimigos" variant="contorno" size="m" onPress={() => setInimigo(true)} />
            {faltam.length ? (
              <Button label={faltam.length === 1 ? `+ ${faltam[0].name}` : `+ ${faltam.length} fichas da mesa`} variant="contorno" size="m" disabled={mudar.isPending} onPress={juntarFichas} />
            ) : null}
            <Button label="Terminar combate" variant="suave" size="m" onPress={() => setATerminar(true)} />
          </View>
        ) : null}
      </ScrollView>

      {mestre && c.combatentes.length ? (
        <View style={{ gap: spacing.xs, paddingVertical: spacing.s }}>
          {mudar.isError ? <Text variant="corpo/s" tone="perigo" align="center" accessibilityLiveRegion="polite">{erroDe(mudar.error) ?? 'Não foi possível mudar o combate.'}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
            {ativo ? <IconButton Icon={Undo2} label="Recuar a vez" size={50} disabled={mudar.isPending} onPress={() => passar('recuar')} />
              : lancada ? <IconButton Icon={Dices} label="Lançar a iniciativa outra vez" size={50} disabled={mudar.isPending} onPress={lancar} /> : null}
            <Button size="m" style={{ flex: 1 }} loading={mudar.isPending}
              label={ativo ? (seguinte ? `Passar a vez a ${seguinte.nome}` : 'Ronda seguinte') : lancada ? 'Começar' : 'Lançar iniciativa'}
              onPress={() => (ativo || lancada ? passar('avancar') : lancar())} />
          </View>
        </View>
      ) : null}

      {!mestre ? <AMaoDoJogador ficha={c.combatentes.find((p) => p.ownerId === eu)?.characterId ?? null} /> : null}

      {aberto ? <CombatenteSheet key={aberto.id} campaignId={c.campaignId} p={aberto} sistema={sistema} mestre={mestre} onClose={() => setAbertoId(null)} /> : null}
      {inimigo ? <InimigoSheet combate={c} sistema={sistema.id} onClose={() => setInimigo(false)} /> : null}
      {aTerminar ? (
        <Confirmar Icon={Flag} titulo="Terminar o combate?" texto="Sai do ecrã de toda a mesa. Os PV ficam guardados nas fichas." acao="Terminar combate"
          aCorrer={terminar.isPending} erro={erroDe(terminar.error)} onClose={() => setATerminar(false)}
          onConfirmar={() => {
            const rascunho = resumirCombate(c);
            // mutateAsync: ao terminar, este ecrã sai antes de um onSuccess do mutate chegar a correr.
            terminar.mutateAsync({ repetir: true, pedido: () => ({ caminho: '/terminar' }) }).then(() => onTerminado(rascunho), () => {});
          }} />
      ) : null}
    </View>
  );
}

/** O que um jogador usa na sua vez, sem sair do combate por muito tempo: a ficha e os dados. */
function AMaoDoJogador({ ficha }: { ficha: string | null }) {
  const abrirDados = useMesa((s) => s.abrirDados);
  return (
    <View style={{ flexDirection: 'row', gap: spacing.s, paddingVertical: spacing.s }}>
      {ficha ? <Button label="A minha ficha" variant="contorno" size="m" style={{ flex: 1 }} onPress={() => router.push(`/personagens/${ficha}`)} /> : null}
      <Button label="Lançar dados" size="m" style={{ flex: 1 }} onPress={abrirDados} />
    </View>
  );
}

/** Faixa dourada de quem está a jogar, como na TV. */
function Vez({ c, eu }: { c: Combate; eu?: string }) {
  const { colors } = useTheme();
  const seguinte = aSeguir(c);
  return (
    <View accessible accessibilityLiveRegion="polite" style={{ gap: 2, padding: spacing.m, borderRadius: radius.m, backgroundColor: colors.superficie.marca }}>
      <Text variant="nome/m" tone="sobreMarca">{resumoCombate(c, eu).texto}</Text>
      {seguinte ? <Text variant="corpo/s" tone="sobreMarca" style={{ fontFamily: fonts.textoSemiBold }}>{`A seguir: ${seguinte.nome}`}</Text> : null}
    </View>
  );
}
