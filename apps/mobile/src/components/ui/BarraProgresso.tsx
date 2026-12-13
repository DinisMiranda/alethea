import { View } from 'react-native';
import { radius } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { percentagem } from '@/lib/numeros';

/** Barra de 6 de altura: trilho cinzento, enchimento dourado (PV, PE, perfil completo). */
export function BarraProgresso({ atual, maximo, label, cor }: { atual: number; maximo: number; label: string; cor?: string }) {
  const { colors } = useTheme();
  const p = percentagem(atual, maximo);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: p, text: `${atual} de ${maximo}` }}
      style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.superficie.campo, overflow: 'hidden' }}>
      <View style={{ width: `${p}%`, height: '100%', borderRadius: radius.pill, backgroundColor: cor ?? colors.superficie.marca }} />
    </View>
  );
}
