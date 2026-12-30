import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '@alethea/tokens';
import { FaixaCombate } from '@/components/combate/FaixaCombate';
import { BarraLigacao } from '@/components/offline/BarraLigacao';
import { useTheme } from '@/theme';
import { LARGURA } from '@/lib/layout';
import { useLayout } from '@/lib/useLayout';
import { Divisor } from './Divisor';

type Props = PropsWithChildren<{
  scroll?: boolean;
  divisor?: boolean;
  /** Largura máxima do conteúdo no iPad e no PC: 'texto' (formulários), 'lista' (grelhas) ou 'total'. */
  largura?: keyof typeof LARGURA | 'total';
}>;

/**
 * Base de todos os ecrãs: fundo do tema, margem lateral de 27 e o divisor no topo.
 * Fora do telemóvel, o conteúdo fica numa coluna centrada com largura máxima.
 */
export function Screen({ children, scroll = false, divisor = true, largura = 'lista' }: Props) {
  const { colors } = useTheme();
  const { compacto } = useLayout();
  const coluna = !compacto && largura !== 'total' ? { maxWidth: LARGURA[largura], width: '100%' as const, alignSelf: 'center' as const } : null;
  const content = (
    <View style={[{ flex: 1, paddingHorizontal: spacing.margemLateral }, coluna]}>
      {divisor && <View style={{ alignItems: 'center', paddingTop: spacing.xxs }}><Divisor /></View>}
      {children}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.superficie.fundo }} edges={['top', 'left', 'right']}>
      <BarraLigacao />
      <FaixaCombate />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
