import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';

/** Cabeçalho dos ecrãs: voltar (opcional), título gótico e ações à direita. */
export function Header({ title, back, right, meta }: { title: string; back?: boolean; right?: ReactNode; meta?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, marginTop: spacing.l, marginBottom: spacing.l, minHeight: 44 }}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}>
          <ChevronLeft size={24} color={colors.icone.principal} />
        </Pressable>
      ) : null}
      <Text variant="titulo/m" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold, flexShrink: 1 }} numberOfLines={1}>{title}</Text>
      {meta ? <Text variant="corpo/xs" tone="marca" style={{ fontFamily: fonts.textoSemiBold, marginTop: 6 }}>{meta}</Text> : null}
      <View style={{ marginLeft: 'auto', flexDirection: 'row', gap: spacing.xs }}>{right}</View>
    </View>
  );
}
