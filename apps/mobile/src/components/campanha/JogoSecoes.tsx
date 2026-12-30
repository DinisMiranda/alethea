import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { NotaCard } from '@/components/NotaCard';
import { TermosSheet } from '@/components/TermosSheet';
import { Button, Interruptor, ListRow, Text } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useEditarCampanha } from '@/lib/queries';
import type { Sistema } from '@/lib/sistemas';
import type { CampaignDetail, Note } from '@/lib/types';
import { ListaNumerada, Secao, TabelaReferencia } from './Secao';

/** O jogo: o que é o sistema, como se joga e o que cada papel precisa de saber. */
export function GuiaSecao({ sistema, conhecido, onPersonalizar }: { sistema: Sistema; conhecido: boolean; onPersonalizar?: () => void }) {
  const [termos, setTermos] = useState(false);
  if (!conhecido) {
    return (
      <Secao titulo="Sistema e guia">
        <Text variant="corpo/s" tone="secundario">Este sistema ainda não tem guia na Alethea. Escrevam as regras essenciais nas Regras da casa.</Text>
      </Secao>
    );
  }
  return (
    <Secao titulo="Sistema e guia" contagem={sistema.edicao}
      acao={onPersonalizar ? { label: 'Personalizar', accessibilityLabel: 'Personalizar o conteúdo do sistema', onPress: onPersonalizar } : undefined}>
      <Text variant="nome/s">{sistema.variante ?? sistema.nome}</Text>
      {sistema.variante ? <Text variant="corpo/s" tone="secundario">{sistema.nome}{sistema.edicao ? ` (${sistema.edicao})` : ''}, com mudanças da mesa</Text>
        : onPersonalizar && sistema.edicao ? <Text variant="corpo/s" tone="secundario">{sistema.edicao}</Text> : null}
      {sistema.notasDaMesa ? <Text variant="corpo/s" tone="secundario">{sistema.notasDaMesa}</Text> : null}
      <Text variant="corpo/m">{sistema.guia.resumo}</Text>
      <Text variant="corpo/s" tone="secundario">{sistema.resolucao.resumo}</Text>
      <Text variant="corpo/m" style={{ marginTop: spacing.xs }} accessibilityRole="header">Como se joga</Text>
      <ListaNumerada itens={sistema.guia.comoJogar} />
      <Button label="O que quer dizer cada termo" variant="contorno" size="m" onPress={() => setTermos(true)} />
      {termos ? <TermosSheet sistema={sistema} onClose={() => setTermos(false)} /> : null}
      <Text variant="legenda" tone="secundario" style={{ marginTop: spacing.xs }}>{sistema.licenca.texto}</Text>
    </Secao>
  );
}

export function ParaTiSecao({ sistema, mestre }: { sistema: Sistema; mestre: boolean }) {
  return (
    <Secao titulo={mestre ? 'Para o mestre' : 'Para os jogadores'}>
      <ListaNumerada itens={mestre ? sistema.guia.mestre : sistema.guia.jogadores} />
      {!mestre ? <Text variant="corpo/s" tone="secundario">{sistema.geracao}</Text> : null}
    </Secao>
  );
}

export function ReferenciasSecao({ sistema, compacto }: { sistema: Sistema; compacto: boolean }) {
  if (!sistema.referencias.length) return null;
  return (
    <Secao titulo="Referências">
      {sistema.referencias.map((r, i) => <TabelaReferencia key={r.titulo} referencia={r} fechavel={compacto} aberta={i === 0} />)}
    </Secao>
  );
}

/** Regras da casa: o mestre liga e desliga cada uma; os jogadores veem o estado. */
export function RegrasCasaSecao({ campanha, mestre }: { campanha: CampaignDetail; mestre: boolean }) {
  const editar = useEditarCampanha(campanha.id);
  const regras = campanha.houseRules ?? [];
  const alternar = (i: number) =>
    editar.mutate({ houseRules: regras.map((r, j) => (j === i ? { ...r, ativa: !r.ativa } : r)) });
  return (
    <Secao titulo="Regras da casa" contagem={regras.length ? `${regras.filter((r) => r.ativa).length} ligadas` : undefined}>
      {!regras.length ? <Text variant="corpo/s" tone="secundario">Sem regras da casa.</Text> : null}
      {regras.map((r, i) => (
        <ListRow key={`${r.texto}-${i}`} title={r.texto} accessibilityRole={mestre ? 'switch' : undefined} accessibilityState={{ checked: r.ativa }}
          meta={mestre ? undefined : r.ativa ? 'Ligada' : 'Desligada'} metaTone={r.ativa ? 'marca' : 'secundario'}
          onPress={mestre && !editar.isPending ? () => alternar(i) : undefined}
          right={mestre ? <Interruptor value={r.ativa} label={r.texto} decorativo /> : undefined} />
      ))}
      {editar.isError ? <Text variant="corpo/s" tone="perigo">{erroDe(editar.error)}</Text> : null}
    </Secao>
  );
}

export function NotasSecao({ campaignId, nome, notas }: { campaignId: string; nome: string; notas: Note[] }) {
  const recentes = notas.filter((n) => n.campaignId === campaignId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  return (
    <Secao titulo="Notas recentes">
      {!recentes.length ? <Text variant="corpo/s" tone="secundario">Sem notas desta campanha.</Text> : null}
      <View style={{ gap: spacing.xs }}>
        {recentes.map((n) => <NotaCard key={n.id} nota={n} campanha={nome} linhas={2} />)}
      </View>
      <Button label={recentes.length ? 'Ver todas as notas' : 'Escrever uma nota'} variant="contorno" size="m"
        onPress={() => router.push(recentes.length ? { pathname: '/notas', params: { campanha: campaignId } } : { pathname: '/notas/nova', params: { campanha: campaignId } })} />
    </Secao>
  );
}
