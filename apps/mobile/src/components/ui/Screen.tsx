import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Divisor } from './Divisor';

type Props = PropsWithChildren<{ scroll?: boolean; divisor?: boolean }>;

/** Base de todos os ecrãs: fundo do tema, margem lateral de 27 e o divisor no topo. */
export function Screen({ children, scroll = false, divisor = true }: Props) {
  const { colors } = useTheme();
  const content = (
    <View style={{ flex: 1, paddingHorizontal: spacing.margemLateral }}>
      {divisor && <View style={{ alignItems: 'center', paddingTop: spacing.xxs }}><Divisor /></View>}
      {children}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.superficie.fundo }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
