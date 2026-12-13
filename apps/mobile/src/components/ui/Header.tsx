import type { ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { fonts, spacing, touchTarget } from '@alethea/tokens';
import { Text } from './Text';
import { IconButton } from './IconButton';

type Props = {
  title: string;
  /** Voltar redondo com contorno (o único estilo de voltar da app). */
  back?: boolean;
  /** 'inicio' nos separadores e fluxos; 'centro' no perfil, definições e assistente. */
  align?: 'inicio' | 'centro';
  right?: ReactNode;
  meta?: string;
};

const voltar = () => (router.canGoBack() ? router.back() : router.navigate('/'));

/** Cabeçalho dos ecrãs: voltar (opcional), título gótico e ações à direita. */
export function Header({ title, back, align = 'inicio', right, meta }: Props) {
  const centro = align === 'centro';
  const lado = (conteudo: ReactNode) => (
    <View style={{ minWidth: centro ? touchTarget : undefined, flexDirection: 'row', gap: spacing.xs }}>{conteudo}</View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, marginTop: spacing.l, marginBottom: spacing.l, minHeight: touchTarget }}>
      {back || centro ? lado(back ? <IconButton Icon={ChevronLeft} label="Voltar" onPress={voltar} /> : null) : null}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.s, justifyContent: centro ? 'center' : 'flex-start' }}>
        <Text variant={centro ? 'titulo/l' : 'titulo/m'} accessibilityRole="header" align={centro ? 'center' : undefined}
          style={{ fontFamily: fonts.goticaSemiBold, flexShrink: 1 }} numberOfLines={1}>{title}</Text>
        {meta ? <Text variant="corpo/xs" tone="marca" style={{ fontFamily: fonts.textoSemiBold, marginTop: 6 }}>{meta}</Text> : null}
      </View>
      {centro ? lado(right) : right ? <View style={{ flexDirection: 'row', gap: spacing.xs }}>{right}</View> : null}
    </View>
  );
}
