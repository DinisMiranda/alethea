import { useId } from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { fonts } from '@alethea/tokens';
import { fonteImagem } from '@/lib/imagem';
import { useTheme } from '@/theme';
import { Estrela } from './ArcCard';
import { Text } from './ui';

type Props = {
  nome: string;
  sistema?: string;
  capaUrl?: string | null;
  largura?: number;
  onPress?: () => void;
  /** Rótulo do leitor de ecrã, quando o toque faz outra coisa (num carrossel, trazer o arco para o centro). */
  accessibilityHint?: string;
};

/**
 * Cartão de campanha da Home (Drafts3, HOME 895:3233): arco de topo arredondado (289×165) com moldura dupla,
 * a capa a escurecer para baixo, o nome por cima da capa e, pousado na borda de baixo, uma estrela entre dois pontos.
 */
export function CampanhaArco({ nome, sistema, capaUrl, largura = 289, onPress, accessibilityHint }: Props) {
  const { colors } = useTheme();
  const id = useId().replace(/:/g, '');
  const altura = Math.round(largura * (165 / 289));
  // Proporções do Figma: a moldura ocupa 90 % da altura e o topo tem um raio de ~36 % da largura.
  const alturaMoldura = Math.round(altura * 0.9);
  const raio = Math.round(largura * 0.36);
  const fonte = fonteImagem(capaUrl);
  const estrela = Math.round(largura * 0.12), ponto = Math.max(5, Math.round(largura * 0.029));

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sistema ? `${nome}, ${sistema}` : nome} accessibilityHint={accessibilityHint}
      onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ width: largura, height: altura, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ height: alturaMoldura, borderWidth: 1.5, borderColor: colors.borda.marca, borderTopLeftRadius: raio, borderTopRightRadius: raio, padding: 3 }}>
        <View style={{ flex: 1, overflow: 'hidden', borderWidth: 1, borderColor: colors.borda.marca, borderTopLeftRadius: raio - 4, borderTopRightRadius: raio - 4, backgroundColor: colors.superficie.campo, justifyContent: 'flex-end', alignItems: 'center' }}>
          {fonte ? <Image source={fonte} accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" /> : null}
          {/* A capa escurece para baixo, para o nome se ler sobre qualquer imagem. */}
          <Svg width="100%" height="70%" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <Defs>
              <LinearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.fixa.preto} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.fixa.preto} stopOpacity={0.85} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${id}c)`} />
          </Svg>
          <Text variant="corpo/l" align="center" numberOfLines={1}
            style={{ fontFamily: fonts.textoMedium, maxWidth: largura - 40, marginBottom: Math.round(estrela * 0.55), color: colors.fixa.branco }}>
            {nome}
          </Text>
        </View>
      </View>
      {/* Ornamento pousado na borda de baixo da moldura. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 0, right: 0, top: alturaMoldura - estrela / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.round(estrela * 0.2) }}>
        <View style={{ width: ponto, height: ponto, borderRadius: ponto / 2, backgroundColor: colors.borda.marca }} />
        <Estrela size={estrela} color={colors.borda.marca} />
        <View style={{ width: ponto, height: ponto, borderRadius: ponto / 2, backgroundColor: colors.borda.marca }} />
      </View>
    </Pressable>
  );
}
