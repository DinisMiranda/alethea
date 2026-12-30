import { Pressable, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { useAuth } from '@/lib/auth';
import { useLigacao } from '@/lib/ligacao';
import { useOffline } from '@/lib/offline/store';
import { useTheme } from '@/theme';
import { Text } from '../ui/Text';

const alteracoes = (n: number) => `${n} ${n === 1 ? 'alteração' : 'alterações'}`;

/** Faixa no topo dos ecrãs: sem ligação, com alterações por enviar ou com alterações recusadas. */
export function BarraLigacao() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const ligado = useLigacao((s) => s.emLinha);
  const { pendentes, recusadas, esquecerRecusadas } = useOffline();
  if (!user) return null;
  const n = pendentes.length;
  const faixa = { paddingVertical: spacing.xs, paddingHorizontal: spacing.m, backgroundColor: colors.superficie.aviso };

  if (recusadas) {
    return (
      <Pressable onPress={esquecerRecusadas} accessibilityRole="button" accessibilityHint="Fecha este aviso" style={[faixa, { minHeight: 44, justifyContent: 'center' }]}>
        <Text variant="corpo/s" tone="aviso" align="center">{`O servidor não aceitou ${alteracoes(recusadas)} da ficha. Toca para fechar.`}</Text>
      </Pressable>
    );
  }
  if (ligado && !n) return null;
  return (
    <View style={faixa} accessibilityLiveRegion="polite">
      <Text variant="corpo/s" tone="aviso" align="center">
        {ligado ? `${alteracoes(n)} por enviar` : `Sem ligação · ${n ? `${alteracoes(n)} por enviar` : 'a mostrar o que está guardado'}`}
      </Text>
    </View>
  );
}
