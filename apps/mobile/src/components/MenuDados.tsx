import { useEffect } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, duration, radius, spacing } from '@alethea/tokens';
import { posicoesArco } from '@/lib/arco';
import { useMesa, type ContextoTeste } from '@/lib/mesa';
import { planoDoTeste } from '@/lib/dados/mao';
import type { RollBody } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';
import { D20Icon } from './D20Icon';
import { DadoBotao } from './DadoBotao';
import { Text } from './ui';

/** Ordem do arco do Figma (Menu dos Dados · v2): d20 ao centro e em destaque. */
const ARCO = [4, 6, 20, 8, 12] as const;
const RAIO = 150;

/**
 * Menu dos Dados (Drafts3, 851:5955): abre com o toque longo no botão Início (ou com o item
 * "Dados" da barra lateral). Cinco dados em arco; com uma ficha aberta, também "Testar perícia".
 */
export function MenuDados() {
  const { colors, reduzirMovimento: reduzir } = useTheme();
  const { compacto, width } = useLayout();
  const insets = useSafeAreaInsets();
  const { menuDadosAberto, fecharDados, contextoTeste, lancarExpressao, testarNaMesa } = useMesa();

  // Na web, Esc fecha (o Modal do react-native-web não o faz sozinho).
  useEffect(() => {
    if (Platform.OS !== 'web' || !menuDadosAberto) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && fecharDados();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuDadosAberto, fecharDados]);

  /** Os dados do menu caem na mesa do ecrã Dados (é lá que se veem rolar e que fica o resultado). */
  const lancarDado = (lados: number) => { fecharDados(); lancarExpressao(`1d${lados}`); router.navigate('/dados'); };
  const testar = ({ nome, resumo, plano }: ContextoTeste['pericias'][number], body: RollBody) => {
    fecharDados();
    testarNaMesa({ titulo: `Teste · ${contextoTeste?.nome ?? ''} · ${nome}`, resumo: resumo ?? nome, body, plano: plano ?? planoDoTeste('d20', {}), fichaId: contextoTeste?.characterId });
    router.navigate('/dados');
  };

  const raio = Math.min(RAIO, (width - spacing.l * 2) / 2 - 40);
  const posicoes = posicoesArco(ARCO.length, raio, 170);

  return (
    <>
      <Modal visible={menuDadosAberto} transparent animationType={reduzir ? 'none' : 'fade'} onRequestClose={fecharDados} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: colors.fixa.escurecimentoForte, paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.m, alignItems: 'center' }}>
          {/* Fundo tocável por trás do conteúdo: não envolve os dados, para o leitor de ecrã os alcançar. */}
          <Pressable accessible={false} importantForAccessibility="no" onPress={fecharDados} style={StyleSheet.absoluteFill} />
          <Text variant="display/m" align="center" accessibilityRole="header">Escolhe o dado</Text>
          <Text variant="corpo/s" tone="secundario" align="center">Toca num dado para rolar · toca fora para fechar</Text>

          {contextoTeste ? (
            <View pointerEvents="box-none" style={{ alignSelf: 'stretch', marginTop: spacing.l, gap: spacing.xs }}>
              <Text variant="corpo/m" tone="marca" align="center" style={{ fontFamily: fonts.textoSemiBold }}>Testar perícia · {contextoTeste.nome}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.l }}>
                {contextoTeste.pericias.filter((p) => p.atributo).map((p) => (
                  <Pressable key={p.nome} accessibilityRole="button" accessibilityLabel={`Testar ${p.nome}`}
                    onPress={() => testar(p, { characterId: contextoTeste.characterId, skill: p.nome, attribute: p.atributo, campaignId: contextoTeste.campaignId, label: p.nome })}
                    style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.m, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, backgroundColor: colors.superficie.fundo, opacity: pressed ? 0.7 : 1 })}>
                    <Text variant="corpo/s" style={{ fontFamily: fonts.textoSemiBold }}>{p.nome}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* O arco fica por cima do botão Início no telemóvel e ao centro no iPad e no PC. */}
          <View pointerEvents="box-none" style={{ flex: 1, alignSelf: 'stretch', justifyContent: compacto ? 'flex-end' : 'center', alignItems: 'center' }}>
            <View pointerEvents="box-none" style={{ width: raio * 2 + 100, height: raio + 130, alignItems: 'center', justifyContent: 'flex-end' }}>
              {posicoes.map((pos, i) => (
                // A posição fica numa View normal: no telemóvel, a animação de entrada do Reanimated
                // substitui o transform do próprio Animated.View, e os dados ficavam todos no mesmo sítio.
                <View key={ARCO[i]} pointerEvents="box-none"
                  style={{ position: 'absolute', bottom: 40, transform: [{ translateX: pos.x }, { translateY: pos.y }] }}>
                  <Animated.View entering={reduzir ? undefined : ZoomIn.delay(i * 40).duration(duration.base)}>
                    <DadoBotao lados={ARCO[i]} destaque={ARCO[i] === 20} onPress={() => lancarDado(ARCO[i])} />
                  </Animated.View>
                </View>
              ))}
              <Animated.View entering={reduzir ? undefined : FadeIn.duration(duration.base)}
                style={{ width: 92, height: 92, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center' }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Fechar os dados" onPress={fecharDados}
                  style={{ width: 70, height: 70, borderRadius: radius.pill, backgroundColor: colors.superficie.destaque, alignItems: 'center', justifyContent: 'center' }}>
                  <D20Icon color={colors.icone.sobreDestaque} />
                </Pressable>
              </Animated.View>
            </View>
          </View>

          <Pressable accessibilityRole="link" onPress={() => { fecharDados(); router.navigate('/dados'); }} hitSlop={8}
            style={{ minHeight: 44, justifyContent: 'center', marginTop: spacing.s, paddingHorizontal: spacing.m, borderRadius: radius.pill, backgroundColor: colors.superficie.fundo }}>
            <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoSemiBold, textDecorationLine: 'underline' }}>Mais dados e histórico</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
