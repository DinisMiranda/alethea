import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Trash2, UserMinus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { CampanhaArco } from '@/components/CampanhaArco';
import { EscolherArte } from '@/components/EscolherArte';
import { Button, Header, ListRow, Rotulo, Screen, Segmented, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { keys, useCampaign, useEditarCampanha, useEliminarCampanha, useRemoverMembro } from '@/lib/queries';
import { catalogoDe, ESTADO_CAMPANHA, sistemaDe } from '@/lib/sistemas';
import type { Campaign, CampaignDetail, Member } from '@/lib/types';
import { useTheme } from '@/theme';

/**
 * Editar campanha (só o mestre): nome, descrição, capa e estado; tirar jogadores; eliminar a campanha.
 * A interface só aparece ao mestre, mas quem garante é o servidor (403 para os outros).
 */
export default function EditarCampanha() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campanha = useCampaign(id ?? '');

  if (!campanha.data) {
    return (
      <Screen largura="texto">
        <Header title="Editar campanha" back />
        {campanha.isError ? <Text tone="secundario">Não foi possível abrir esta campanha.</Text> : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }
  if (campanha.data.role !== 'mestre') return <Redirect href={{ pathname: '/campanhas/[id]', params: { id: campanha.data.id } }} />;
  return <Formulario c={campanha.data} />;
}

const ESTADOS = (Object.keys(ESTADO_CAMPANHA) as Campaign['status'][]).map((value) => ({ value, label: ESTADO_CAMPANHA[value] }));

function Formulario({ c }: { c: CampaignDetail }) {
  const me = useAuth((s) => s.user);
  const [nome, setNome] = useState(c.name);
  const [descricao, setDescricao] = useState(c.description ?? '');
  const [capa, setCapa] = useState<string | null>(c.coverUrl ?? null);
  const [estado, setEstado] = useState<Campaign['status']>(c.status);
  const [escolherCapa, setEscolherCapa] = useState(false);
  const [remover, setRemover] = useState<Member | null>(null);
  const [eliminar, setEliminar] = useState(false);

  const editar = useEditarCampanha(c.id);
  const tirar = useRemoverMembro(c.id);
  const apagar = useEliminarCampanha(c.id);
  const qc = useQueryClient();

  const base = catalogoDe(sistemaDe(c.system));
  const temCatalogo = base.atributos.length > 0 || base.pericias.length > 0;
  const jogadores = c.members.filter((m) => m.userId !== me?.id && m.role !== 'mestre');
  const mudou = nome.trim() !== c.name || descricao.trim() !== (c.description ?? '') || capa !== (c.coverUrl ?? null) || estado !== c.status;
  const guardar = () => editar.mutate(
    { name: nome.trim(), description: descricao.trim(), status: estado, ...(capa !== (c.coverUrl ?? null) ? { coverUrl: capa } : {}) },
    { onSuccess: () => router.back() },
  );

  return (
    <Screen largura="texto">
      <Header title="Editar campanha" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View style={{ alignItems: 'center', gap: spacing.s }}>
          <CampanhaArco nome={nome.trim() || c.name} sistema={c.system} capaUrl={capa} largura={220} onPress={() => setEscolherCapa(true)}
            accessibilityHint="Escolher outra capa" />
          <Button label="Mudar capa" variant="suave" size="m" onPress={() => setEscolherCapa(true)} />
        </View>

        <TextField label="Nome" value={nome} onChangeText={setNome} maxLength={80} error={nome.trim().length < 2 ? 'O nome precisa de pelo menos 2 letras.' : undefined} />
        <TextField label="Descrição" value={descricao} onChangeText={setDescricao} maxLength={2000} multiline placeholder="Do que trata a campanha?" />

        <View style={{ gap: spacing.xs }}>
          <Rotulo>Estado</Rotulo>
          <Segmented<Campaign['status']> variant="contido" label="Estado da campanha" value={estado} onChange={setEstado} options={ESTADOS} />
        </View>

        <View style={{ gap: spacing.xs }}>
          <Rotulo>Sistema</Rotulo>
          <Text variant="corpo/m">{c.system}</Text>
          <Text variant="corpo/s" tone="secundario">O sistema escolhe-se ao criar a campanha: as fichas dos jogadores dependem dele.</Text>
          {temCatalogo ? (
            <ListRow title="Conteúdo do sistema" subtitle="Perícias, origens, recursos e guia desta mesa" meta={c.personalizada ? 'Personalizado' : 'Do livro'}
              metaTone={c.personalizada ? 'marca' : 'secundario'} revisto={!!c.personalizada} chevron
              onPress={() => router.push({ pathname: '/campanhas/personalizar', params: { id: c.id } })} />
          ) : null}
        </View>

        <View style={{ gap: spacing.xxs }}>
          <Rotulo>Jogadores</Rotulo>
          {jogadores.length ? jogadores.map((m) => (
            <ListRow key={m.userId} title={m.username ?? 'Jogador'} subtitle="Jogador"
              right={<Button label="Remover" variant="contorno" size="m" onPress={() => setRemover(m)} accessibilityLabel={`Remover ${m.username ?? 'jogador'} da campanha`} />} />
          )) : <Text variant="corpo/s" tone="secundario">Ainda não há jogadores. Convida-os a partir da página da campanha.</Text>}
        </View>

        {editar.error ? <Text variant="corpo/s" tone="aviso" accessibilityLiveRegion="polite">{erroDe(editar.error)}</Text> : null}
        <Button label="Guardar alterações" size="m" disabled={!mudou || nome.trim().length < 2} loading={editar.isPending} onPress={guardar} />

        <View style={{ gap: spacing.xs, marginTop: spacing.l }}>
          <Rotulo>Zona de perigo</Rotulo>
          <Text variant="corpo/s" tone="secundario">Eliminar a campanha apaga as sessões e as notas de todos sobre ela, incluindo as dos jogadores, e tira toda a gente. As fichas continuam com os donos, sem campanha. Não se pode desfazer.</Text>
          <Button label="Eliminar campanha" variant="perigo" size="m" onPress={() => setEliminar(true)} />
        </View>
      </ScrollView>

      <EscolherArte tipo="capas" visible={escolherCapa} valor={capa} onEscolher={setCapa} onClose={() => setEscolherCapa(false)} />

      <Sheet visible={!!remover} posicao="fundo" Icon={UserMinus} title={`Remover ${remover?.username ?? 'jogador'}?`}
        texto="Deixa de ver a campanha. As fichas dessa pessoa saem da campanha e continuam com ela." onClose={() => setRemover(null)}>
        {tirar.error ? <Text variant="corpo/s" tone="aviso">{erroDe(tirar.error)}</Text> : null}
        <Button label="Remover da campanha" variant="perigo" size="m" loading={tirar.isPending}
          onPress={() => remover && tirar.mutate(remover.userId, { onSuccess: () => setRemover(null) })} />
        <Button label="Cancelar" variant="contorno" size="m" onPress={() => setRemover(null)} />
      </Sheet>

      <Sheet visible={eliminar} posicao="fundo" Icon={Trash2} title={`Eliminar ${c.name}?`}
        texto="Apaga a campanha, as sessões e as notas de todos sobre ela. As fichas ficam com os donos, sem campanha. Não se pode desfazer." onClose={() => setEliminar(false)}>
        {apagar.error ? <Text variant="corpo/s" tone="aviso">{erroDe(apagar.error)}</Text> : null}
        <Button label="Eliminar para sempre" variant="perigo" size="m" loading={apagar.isPending}
          onPress={() => apagar.mutate(undefined, { onSuccess: () => { qc.removeQueries({ queryKey: keys.campaign(c.id) }); router.dismissAll(); router.replace('/campanhas'); } })} />
        <Button label="Cancelar" variant="contorno" size="m" onPress={() => setEliminar(false)} />
      </Sheet>
    </Screen>
  );
}
