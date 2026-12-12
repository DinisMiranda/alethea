import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { X } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { LARGURA } from '@/lib/layout';
import { Text } from './Text';

type Props = PropsWithChildren<{ visible: boolean; title: string; onClose: () => void }>;

/** Modal centrado do DS2 (ex.: "Entrar numa campanha"): cartão com pega dourada no topo e fecho. */
export function Sheet({ visible, title, onClose, children }: Props) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Fechar" onPress={onClose} style={{ flex: 1, backgroundColor: colors.fixa.escurecimento, justifyContent: 'center', paddingHorizontal: spacing.m }}>
          <Pressable accessibilityViewIsModal onPress={() => {}} style={{ backgroundColor: colors.superficie.cartao, borderRadius: radius.l, padding: spacing.l, gap: spacing.m, width: '100%', maxWidth: LARGURA.texto, alignSelf: 'center' }}>
            <View style={{ position: 'absolute', top: 0, alignSelf: 'center', width: 76, height: 3, borderRadius: 2, backgroundColor: colors.superficie.marca }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} hitSlop={12} style={{ position: 'absolute', top: spacing.m, right: spacing.m }}>
              <X size={18} color={colors.icone.principal} />
            </Pressable>
            <Text variant="titulo/m" align="center" style={{ fontFamily: fonts.goticaSemiBold, marginTop: spacing.s }}>{title}</Text>
            {children}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
