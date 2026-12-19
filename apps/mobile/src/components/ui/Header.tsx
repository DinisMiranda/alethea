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
  /** Voltar próprio (por exemplo, de uma secção para a lista no mesmo ecrã). */
  onVoltar?: () => void;
};

const voltar = () => (router.canGoBack() ? router.back() : router.navigate('/'));

/** Cabeçalho dos ecrãs: voltar (opcional), título gótico e ações à direita. */
export function Header({ title, back, align = 'inicio', right, meta, onVoltar }: Props) {
  const centro = align === 'centro';
  // Ao centro, os dois lados ocupam o mesmo (flex 1) para o título ficar mesmo a meio, tenha a direita um ou dois botões.
  const lado = (conteudo: ReactNode, fim?: boolean) => (
    <View style={{ flex: centro ? 1 : undefined, minWidth: centro ? touchTarget : undefined, flexDirection: 'row', gap: spacing.xs, justifyContent: fim ? 'flex-end' : 'flex-start' }}>{conteudo}</View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, marginTop: spacing.l, marginBottom: spacing.l, minHeight: touchTarget }}>
      {back || centro ? lado(back ? <IconButton Icon={ChevronLeft} label="Voltar" onPress={onVoltar ?? voltar} /> : null) : null}
      <View style={{ flex: centro ? undefined : 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.s, justifyContent: centro ? 'center' : 'flex-start' }}>
        <Text variant={centro ? 'titulo/l' : 'titulo/m'} accessibilityRole="header" align={centro ? 'center' : undefined}
          style={{ fontFamily: fonts.goticaSemiBold, flexShrink: 1 }} numberOfLines={1}>{title}</Text>
        {meta ? <Text variant="corpo/xs" tone="marca" style={{ fontFamily: fonts.textoSemiBold, marginTop: 6 }}>{meta}</Text> : null}
      </View>
      {centro ? lado(right, true) : right ? <View style={{ flexDirection: 'row', gap: spacing.xs }}>{right}</View> : null}
    </View>
  );
}
