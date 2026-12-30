import { useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { CodigoTv } from '@/components/combate/CodigoTv';
import { Cartao } from '@/components/Ficha';
import { Button, ChipRow, Header, Interruptor, ListRow, Rotulo, Screen, Text } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useCampaigns, useDesligarTv, useLigarTv, useMudarTv, useTvs } from '@/lib/queries';
import type { OpcoesTv, Tv } from '@/lib/types';
import { useTheme } from '@/theme';

const OPCOES: { chave: keyof OpcoesTv; titulo: string; texto: string }[] = [
  { chave: 'iniciativa', titulo: 'Ordem de iniciativa', texto: 'Quem joga e quem vem a seguir' },
  { chave: 'dados', titulo: 'Resultados dos dados', texto: 'Os lançamentos feitos para a mesa' },
  { chave: 'vidaInimigos', titulo: 'Vida dos inimigos', texto: 'Sem isto, só se vê se estão feridos' },
];

/** Emparelhar a TV (Figma 851:4776): o mestre escreve o código que ela mostra e escolhe o que aparece. */
export default function LigarTv() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const campanhas = useCampaigns('mestre');
  const minhas = campanhas.data ?? [];
  const [escolhida, setEscolhida] = useState<string | null>(id ?? null);
  const campanha = minhas.find((c) => c.id === escolhida) ?? minhas[0];

  return (
    <Screen largura="texto">
      <Header title="Ligar à TV" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        {campanha ? (
          <>
            <View style={{ gap: spacing.xs }}>
              <Rotulo>Campanha a mostrar</Rotulo>
              {minhas.length > 1 ? <ChipRow label="Campanha a mostrar" value={campanha.id} onChange={setEscolhida} options={minhas.map((c) => ({ value: c.id, label: c.name }))} />
                : <Text>{campanha.name}</Text>}
            </View>
            <Emparelhar key={campanha.id} campaignId={campanha.id} />
          </>
        ) : campanhas.isLoading ? <ActivityIndicator color={colors.icone.marca} />
          : campanhas.isError ? <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => campanhas.refetch()} />
          : (
            <View style={{ gap: spacing.m }}>
              <Text tone="secundario">Só o mestre liga a TV à mesa. Cria uma campanha para a mostrares.</Text>
              <Button label="Criar campanha" variant="contorno" size="m" onPress={() => router.push('/campanhas/criar')} />
            </View>
          )}
      </ScrollView>
    </Screen>
  );
}

function Emparelhar({ campaignId }: { campaignId: string }) {
  const [codigo, setCodigo] = useState('');
  const [opcoes, setOpcoes] = useState<OpcoesTv>({ iniciativa: true, dados: true, vidaInimigos: false });
  const tvs = useTvs(campaignId);
  const ligar = useLigarTv(campaignId);
  const endereco = Platform.OS === 'web' ? `${window.location.host}/tv` : null;

  return (
    <>
      {tvs.data?.map((tv, i) => <TvLigada key={tv.id} campaignId={campaignId} tv={tv} nome={tvs.data.length > 1 ? `TV ${i + 1}` : 'TV ligada'} />)}
      <View style={{ gap: spacing.m }}>
        <Text variant="corpo/s" tone="secundario">
          {endereco ? `No browser da TV, abre ${endereco}. Ela mostra um código de 4 algarismos.` : 'No browser da TV, abre a versão web da Alethea e junta /tv ao endereço. Ela mostra um código de 4 algarismos.'}
        </Text>
        <CodigoTv value={codigo} onChange={(v) => { setCodigo(v); if (ligar.isError) ligar.reset(); }} erro={erroDe(ligar.error) ?? (ligar.isError ? 'Não foi possível ligar a TV.' : undefined)} />
      </View>
      <View>
        <Rotulo>O que aparece na TV</Rotulo>
        <Opcoes valor={opcoes} onMudar={(m) => setOpcoes((o) => ({ ...o, ...m }))} />
      </View>
      <Button label="Ligar à TV" loading={ligar.isPending} disabled={codigo.length < 4} onPress={() => ligar.mutate({ codigo, opcoes }, { onSettled: () => setCodigo('') })} />
    </>
  );
}

function Opcoes({ valor, onMudar }: { valor: OpcoesTv; onMudar: (m: Partial<OpcoesTv>) => void }) {
  return OPCOES.map(({ chave, titulo, texto }) => (
    <ListRow key={chave} title={titulo} subtitle={texto} accessibilityRole="switch" accessibilityState={{ checked: valor[chave] }}
      onPress={() => onMudar({ [chave]: !valor[chave] })} right={<Interruptor value={valor[chave]} label={titulo} decorativo />} />
  ));
}

function TvLigada({ campaignId, tv, nome }: { campaignId: string; tv: Tv; nome: string }) {
  const mudar = useMudarTv(campaignId);
  const desligar = useDesligarTv(campaignId);
  const erro = erroDe(mudar.error) ?? erroDe(desligar.error);
  return (
    <Cartao titulo={nome}>
      <Opcoes valor={tv.opcoes} onMudar={(opcoes) => mudar.mutate({ id: tv.id, opcoes })} />
      {erro ? <Text variant="corpo/s" tone="perigo">{erro}</Text> : null}
      <Button label="Desligar" accessibilityLabel={`Desligar ${nome}`} variant="suave" size="m" loading={desligar.isPending} onPress={() => desligar.mutate(tv.id)} />
    </Cartao>
  );
}
