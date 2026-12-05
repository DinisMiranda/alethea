import { Image, Pressable, View, type ImageSourcePropType } from 'react-native';
import { spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './ui';

type Props = { title: string; image?: ImageSourcePropType; width?: number; onPress?: () => void; nameVariant?: 'titulo/m' | 'corpo/l' };

/**
 * Avatar em arco com contorno dourado: a marca visual da Alethea (capítulo 11).
 * Proporção sempre 0,78. Sem imagem: fundo de campo com a inicial.
 */
export function ArcCard({ title, image, width = 120, onPress, nameVariant = 'titulo/m' }: Props) {
  const { colors } = useTheme();
  const height = width / 0.78;
  const arch = { borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={{ width, alignItems: 'center', gap: spacing.xs }}>
      <View style={[{ width, height, borderWidth: 1.5, borderColor: colors.borda.marca, padding: 4 }, arch]}>
        <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: colors.superficie.campo, alignItems: 'center', justifyContent: 'center' }, { ...arch, borderTopLeftRadius: (width - 8) / 2, borderTopRightRadius: (width - 8) / 2 }]}>
          {image ? <Image source={image} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text variant="titulo/l" tone="marca">{title.charAt(0)}</Text>}
        </View>
      </View>
      <Text variant={nameVariant} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}
