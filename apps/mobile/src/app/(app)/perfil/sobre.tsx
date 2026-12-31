import { ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { spacing } from '@alethea/tokens';
import { Header, Rotulo, Screen, Text } from '@/components/ui';
import { SISTEMAS, catalogoDe } from '@/lib/sistemas';

/** Sobre: o que é a app e a atribuição das licenças dos sistemas (a do SRD de D&D é obrigatória). */
export default function Sobre() {
  const versao = Constants.expoConfig?.version;
  return (
    <Screen largura="texto">
      <Header title="Sobre a Alethea" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="corpo/m">Uma mesa de RPG no bolso: campanhas, fichas, dados, notas e combate, para jogar em grupo.</Text>
          <Text variant="corpo/s" tone="secundario">Projeto académico da ESMAD, 2026/27.{versao ? ` Versão ${versao}.` : ''}</Text>
        </View>
        <View style={{ gap: spacing.m }}>
          <Rotulo>Licenças dos sistemas</Rotulo>
          {SISTEMAS.map((s) => (
            <View key={s.id} style={{ gap: spacing.xxs }}>
              <Text variant="nome/s" accessibilityRole="header">{s.nome}</Text>
              <Text variant="corpo/s" tone="secundario">{catalogoDe(s.id).licenca.texto}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
