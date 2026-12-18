import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { radius, spacing } from '@alethea/tokens';
import type { Note } from '@/lib/types';
import { useTheme } from '@/theme';
import { Text } from './ui';

type Props = {
  /** A última nota de sessão da campanha (ou, sem sessões, a última nota dela); sem nenhuma, convida a escrever. */
  nota: Note | null;
  campanha: string;
  largura: number;
  onPress: () => void;
  accessibilityHint?: string;
};

/**
 * "Notas da última sessão" (Drafts3, HOME 895:3313): por baixo de cada arco de campanha, com moldura dupla,
 * o excerto em duas linhas e a sessão no rodapé.
 */
export function NotaSessaoCard({ nota, campanha, largura, onPress, accessibilityHint }: Props) {
  const { colors } = useTheme();
  const sessao = nota?.sessionNumber ? `Sessão ${nota.sessionNumber}` : nota?.sessionTitle ?? null;
  const titulo = nota && !nota.sessionId ? 'Última nota' : 'Notas da última sessão';
  const excerto = nota ? (nota.body.trim() || nota.title) : 'Ainda não há notas nesta campanha.';
  const rodape = nota ? sessao ?? nota.title : 'Escrever nota';
  // O leitor de ecrã lê o mesmo que se vê (duas linhas), não a nota inteira.
  const resumo = excerto.length > 140 ? `${excerto.slice(0, 140).trimEnd()}…` : excerto;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} accessibilityHint={accessibilityHint}
      accessibilityLabel={nota ? `${titulo} de ${campanha}${sessao ? `, ${sessao}` : ''}: ${resumo}` : `Escrever a primeira nota de ${campanha}`}
      style={({ pressed }) => ({
        width: largura, minHeight: 109, borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.s,
        backgroundColor: colors.superficie.cartao, paddingHorizontal: spacing.m, paddingVertical: spacing.s, gap: spacing.xs,
        opacity: pressed ? 0.85 : 1,
      })}>
      {/* Moldura interior, a 4 px da exterior. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.s - 6 }} />
      <Text variant="titulo/xs" numberOfLines={1}>{titulo}</Text>
      <Text variant="corpo/xs" tone="secundario" numberOfLines={2} style={{ minHeight: 30 }}>{excerto}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="corpo/xs" tone="marca" numberOfLines={1} style={{ flexShrink: 1 }}>{rodape}</Text>
        <ChevronRight size={16} color={colors.icone.marca} />
      </View>
    </Pressable>
  );
}
