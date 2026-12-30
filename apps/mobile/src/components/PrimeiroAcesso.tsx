import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, spacing } from '@alethea/tokens';
import { erroDe } from '@/lib/api';
import { LARGURA } from '@/lib/layout';
import { useGuardarPerfil, useProfile } from '@/lib/queries';
import { SISTEMAS } from '@/lib/sistemas';
import { useTheme } from '@/theme';
import { Button, Interruptor, ListRow, Text } from './ui';

/**
 * Primeiro acesso (RF03): escolher os sistemas que se joga.
 * Aparece enquanto a conta nunca tiver escolhido; "Agora não" grava a lista vazia, para não voltar a perguntar.
 */
export function PrimeiroAcesso() {
  const { colors } = useTheme();
  const perfil = useProfile().data;
  const guardar = useGuardarPerfil();
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [fechadoPor, setFechadoPor] = useState<string | null>(null);

  const visivel = !!perfil && perfil.preferences?.sistemas === undefined && fechadoPor !== perfil.id;
  if (!visivel) return null;

  const alternar = (nome: string) => setEscolhidos((l) => (l.includes(nome) ? l.filter((x) => x !== nome) : [...l, nome]));
  const continuar = () => guardar.mutate({ preferences: { sistemas: escolhidos } });
  // Fecha logo: se não houver ligação, a app não pode ficar presa aqui. Pergunta outra vez na próxima abertura.
  const agoraNao = () => { setFechadoPor(perfil.id); guardar.mutate({ preferences: { sistemas: [] } }); };

  return (
    <Modal visible animationType="fade" onRequestClose={agoraNao} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.superficie.fundo }}>
        <View style={{ flex: 1, width: '100%', maxWidth: LARGURA.texto, alignSelf: 'center', paddingHorizontal: spacing.margemLateral, paddingVertical: spacing.l, gap: spacing.m }}>
          <Text variant="titulo/l" align="center" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold }}>O que jogas?</Text>
          <Text variant="corpo/m" tone="secundario" align="center">
            Os sistemas que escolheres aparecem primeiro quando crias campanhas e personagens. Podes mudar no Perfil.
          </Text>
          <ScrollView style={{ flex: 1 }}>
            {SISTEMAS.filter((s) => s.nome !== 'Sistema próprio').map((s) => {
              const ligado = escolhidos.includes(s.nome);
              return (
                <ListRow key={s.nome} title={s.nome} subtitle={s.descricao} accessibilityRole="switch" accessibilityState={{ checked: ligado }}
                  onPress={() => alternar(s.nome)} right={<Interruptor value={ligado} label={s.nome} decorativo />} />
              );
            })}
          </ScrollView>
          {guardar.error ? <Text variant="corpo/s" tone="perigo" align="center">{erroDe(guardar.error)}</Text> : null}
          <View style={{ gap: spacing.xs }}>
            <Button label="Continuar" size="m" disabled={!escolhidos.length} loading={guardar.isPending} onPress={continuar} />
            <Button label="Agora não" variant="contorno" size="m" disabled={guardar.isPending} onPress={agoraNao} />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
