import { Image, Pressable, View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { fonteImagem } from '@/lib/imagem';
import { useTheme } from '@/theme';
import { Estrela } from './ArcCard';
import { Text } from './ui';

type Props = { nome: string; sistema?: string; capaUrl?: string | null; largura?: number; onPress?: () => void };

/**
 * Cartão de campanha da Home (Drafts3): arco largo deitado (289×165), com a capa,
 * o nome por baixo e um ornamento (estrela entre dois pontos).
 */
export function CampanhaArco({ nome, sistema, capaUrl, largura = 289, onPress }: Props) {
  const { colors } = useTheme();
  const altura = Math.round(largura * (165 / 289));
  const fonte = fonteImagem(capaUrl);
  const arco = { borderTopLeftRadius: largura / 2, borderTopRightRadius: largura / 2, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 };
  const dentro = { ...arco, borderTopLeftRadius: (largura - 10) / 2, borderTopRightRadius: (largura - 10) / 2, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sistema ? `${nome}, ${sistema}` : nome} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ width: largura, alignItems: 'center', gap: spacing.xs, opacity: pressed ? 0.85 : 1 })}>
      <View style={[{ width: largura, height: altura, borderWidth: 1.5, borderColor: colors.borda.marca, padding: 5 }, arco]}>
        <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: colors.superficie.campo, alignItems: 'center', justifyContent: 'center' }, dentro]}>
          {fonte ? (
            <Image source={fonte} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <Text style={{ fontFamily: fonts.gotica, fontSize: Math.round(altura * 0.4), marginTop: altura * 0.15 }} tone="marca">{nome.charAt(0)}</Text>
          )}
        </View>
      </View>
      <Text variant="corpo/l" align="center" numberOfLines={1} style={{ fontFamily: fonts.textoSemiBold, maxWidth: largura }}>{nome}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.borda.marca }} />
        <Estrela size={14} color={colors.borda.marca} />
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.borda.marca }} />
      </View>
    </Pressable>
  );
}
