import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Button, Header, ListRow, Rotulo, Screen, Segmented, Text } from '@/components/ui';
import { EntrarComCodigo } from '@/components/EntrarComCodigo';
import { useCampaigns } from '@/lib/queries';
import { ESTADO_CAMPANHA, PAPEL } from '@/lib/sistemas';
import type { Role } from '@/lib/types';
import { useTheme } from '@/theme';

type Filtro = 'todas' | Role;

/** C1 · Campanhas (C1A Mestre, C1B Jogador): filtro por papel, lista e ações para entrar ou criar. */
export default function Campanhas() {
  const { colors } = useTheme();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [codigo, setCodigo] = useState(false);
  // Vindo do link ou do aviso de um convite: abre logo o modal com o código escrito.
  const { codigo: convite } = useLocalSearchParams<{ codigo?: string }>();
  const fecharCodigo = () => { setCodigo(false); if (convite) router.setParams({ codigo: undefined }); };
  const { data, isLoading, isError, refetch } = useCampaigns(filtro === 'todas' ? undefined : filtro);

  const titulo = filtro === 'todas' ? 'As tuas campanhas' : filtro === 'mestre' ? 'Campanhas como mestre' : 'Campanhas como jogador';

  return (
    <Screen>
      <Header title="Campanhas" />
      <Segmented<Filtro>
        value={filtro}
        onChange={setFiltro}
        options={[{ value: 'todas', label: 'Todas' }, { value: 'mestre', label: 'Mestre' }, { value: 'jogador', label: 'Jogador' }]}
      />
      <ScrollView style={{ marginTop: spacing.l }} contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <Rotulo>{titulo}</Rotulo>
        <View style={{ marginTop: spacing.xs }}>
          {isLoading ? <ActivityIndicator color={colors.icone.marca} style={{ marginVertical: spacing.l }} /> : null}
          {isError && !data ? (
            <View style={{ gap: spacing.s, marginVertical: spacing.m }}>
              <Text variant="corpo/s" tone="secundario">Não foi possível carregar as campanhas.</Text>
              <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => refetch()} />
            </View>
          ) : null}
          {data?.length === 0 ? (
            <Text variant="corpo/s" tone="secundario" style={{ marginVertical: spacing.m }}>
              {filtro === 'todas' ? 'Ainda não estás em nenhuma mesa. Entra com um código ou cria a tua.' : `Não tens campanhas como ${PAPEL[filtro].toLowerCase()}.`}
            </Text>
          ) : null}
          {data?.map((c) => (
            <ListRow key={c.id} title={c.name} subtitle={`${c.system} · ${c.role ? PAPEL[c.role] : ''}`} meta={ESTADO_CAMPANHA[c.status]}
              metaTone={c.status === 'ativa' ? 'marca' : 'secundario'} chevron onPress={() => router.push(`/campanhas/${c.id}`)} />
          ))}
        </View>

        <Rotulo style={{ marginTop: spacing.xl }}>Junta-te a uma mesa</Rotulo>
        <View style={{ gap: spacing.xs, marginTop: spacing.s }}>
          <Button label="Entrar com código" variant="contorno" size="m" onPress={() => setCodigo(true)} />
          <Button label="+ Criar campanha" size="m" onPress={() => router.push('/campanhas/criar')} />
        </View>
      </ScrollView>
      <EntrarComCodigo visible={codigo || !!convite} codigo={convite} onClose={fecharCodigo} />
    </Screen>
  );
}
