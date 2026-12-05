import { Pressable } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { touchTarget } from '@alethea/tokens';
import { useTheme } from '@/theme';

/** Botão redondo só com ícone, com contorno da marca (filtrar, adicionar, voltar). Área de toque de 44. */
export function IconButton({ Icon, label, onPress, size = touchTarget }: { Icon: LucideIcon; label: string; onPress?: () => void; size?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.borda.marca,
        alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
      })}>
      <Icon size={size * 0.45} color={colors.icone.marca} />
    </Pressable>
  );
}
