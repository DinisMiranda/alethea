import { Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fonts, spacing } from '@alethea/tokens';
import { fonteImagem } from '@/lib/imagem';
import { useTheme } from '@/theme';
import { Text } from './ui';

type Props = {
  title: string;
  /** Linha pequena por baixo do nome (ex.: o sistema de jogo). Com caption, o nome passa para dentro do arco. */
  caption?: string;
  imageUrl?: string | null;
  width?: number;
  star?: boolean;
  showName?: boolean;
  onPress?: () => void;
  nameVariant?: 'titulo/m' | 'corpo/l';
};

/** Estrela de quatro pontas que coroa os arcos. */
export function Estrela({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={color} />
    </Svg>
  );
}

/**
 * Avatar em arco com contorno dourado: a marca visual da Alethea (capítulo 11).
 * Proporção sempre 0,78. Sem imagem: fundo de campo com a inicial.
 */
export function ArcCard({ title, caption, imageUrl, width = 120, star = false, showName = true, onPress, nameVariant = 'titulo/m' }: Props) {
  const fonte = fonteImagem(imageUrl);
  const { colors } = useTheme();
  const height = width / 0.78;
  const arch = { borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 };
  const inner = { ...arch, borderTopLeftRadius: (width - 8) / 2, borderTopRightRadius: (width - 8) / 2 };
  const starSize = Math.max(14, width * 0.16);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={caption ? `${title}, ${caption}` : title} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ width, alignItems: 'center', gap: spacing.xs, opacity: pressed ? 0.85 : 1, paddingTop: star ? starSize / 2 : 0 })}>
      <View style={[{ width, height, borderWidth: 1.5, borderColor: colors.borda.marca, padding: 4 }, arch]}>
        <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: colors.superficie.campo, alignItems: 'center', justifyContent: 'center' }, inner]}>
          {fonte ? (
            <Image source={fonte} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <Text variant="titulo/l" tone="marca" style={{ marginBottom: caption ? spacing.l : 0 }}>{title.charAt(0)}</Text>
          )}
          {caption ? (
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.xs, paddingTop: spacing.l, paddingBottom: spacing.xs, backgroundColor: colors.fixa.escurecimento }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.goticaSemiBold, fontSize: Math.round(width * 0.17), color: colors.fixa.branco }}>{title}</Text>
              <Text numberOfLines={1} variant="corpo/xs" style={{ color: colors.fixa.branco, opacity: 0.8, textTransform: 'uppercase' }}>{caption}</Text>
            </View>
          ) : null}
        </View>
      </View>
      {star ? <View style={{ position: 'absolute', top: 0 }}><Estrela size={starSize} color={colors.borda.marca} /></View> : null}
      {!caption && showName ? <Text variant={nameVariant} numberOfLines={1}>{title}</Text> : null}
    </Pressable>
  );
}
