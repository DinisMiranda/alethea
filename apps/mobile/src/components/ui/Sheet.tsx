import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, type LucideIcon } from 'lucide-react-native';
import { fonts, radius, spacing, touchTarget } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { LARGURA } from '@/lib/layout';
import { useLayout } from '@/lib/useLayout';
import { Text } from './Text';

type Props = PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  /** 'centro': modal com pega dourada (Entrar com código). 'fundo': confirmação ancorada em baixo (Terminar sessão). */
  posicao?: 'centro' | 'fundo';
  /** Ícone num círculo por cima do título (só no 'fundo'). */
  Icon?: LucideIcon;
  /** Texto de apoio por baixo do título. */
  texto?: string;
}>;

/** Modal do DS2. No iPad e no PC o modal de fundo fica centrado, como o outro. */
export function Sheet({ visible, title, onClose, posicao = 'centro', Icon, texto, children }: Props) {
  const { colors } = useTheme();
  const { compacto } = useLayout();
  const insets = useSafeAreaInsets();
  const fundo = posicao === 'fundo' && compacto;

  return (
    <Modal visible={visible} transparent animationType={fundo ? 'slide' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.fixa.escurecimento, justifyContent: fundo ? 'flex-end' : 'center', paddingHorizontal: fundo ? 0 : spacing.m }}>
          {/* Fundo tocável por trás do cartão (irmão, não pai: nada de botões dentro de botões na web). */}
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={StyleSheet.absoluteFill} />
          <View accessibilityViewIsModal onAccessibilityEscape={onClose}
            style={{
              backgroundColor: colors.superficie.cartao, gap: spacing.m, width: '100%', maxWidth: fundo ? undefined : LARGURA.texto, alignSelf: 'center',
              padding: spacing.l, paddingBottom: fundo ? spacing.l + insets.bottom : spacing.l,
              borderRadius: fundo ? 0 : radius.l, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l,
            }}>
            {fundo ? (
              <View style={{ alignSelf: 'center', width: 59, height: 4, borderRadius: radius.pill, backgroundColor: colors.texto.secundario, marginTop: -spacing.s }} />
            ) : (
              <>
                <View style={{ position: 'absolute', top: 0, alignSelf: 'center', width: 76, height: 3, borderRadius: radius.pill, backgroundColor: colors.superficie.marca }} />
                <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={{ position: 'absolute', top: spacing.xxs, right: spacing.xxs, width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} color={colors.icone.principal} />
                </Pressable>
              </>
            )}
            {Icon ? (
              <View style={{ alignSelf: 'center', width: 65, height: 65, borderRadius: radius.pill, backgroundColor: colors.superficie.campo, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={30} color={colors.icone.marca} />
              </View>
            ) : null}
            <Text variant="titulo/m" align="center" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold, marginTop: Icon ? 0 : spacing.s }}>{title}</Text>
            {texto ? <Text variant="corpo/m" tone="secundario" align="center">{texto}</Text> : null}
            {children}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
