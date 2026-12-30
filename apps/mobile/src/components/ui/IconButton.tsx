import { Pressable } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { touchTarget } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { estado } from '@/lib/estadoAcessivel';

/** Botão redondo só com ícone, com contorno da marca (filtrar, adicionar, voltar). Área de toque de 44. */
export function IconButton({ Icon, label, onPress, size = touchTarget, disabled = false }: { Icon: LucideIcon; label: string; onPress?: () => void; size?: number; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} {...estado({ disabled })} disabled={disabled} onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.borda.marca,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}>
      <Icon size={size * 0.45} color={colors.icone.marca} />
    </Pressable>
  );
}
