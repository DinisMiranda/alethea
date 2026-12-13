import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Text } from '@/components/ui';
import { dataCurta } from '@/lib/datas';
import type { Note } from '@/lib/types';
import { useTheme } from '@/theme';

/** Cartão de nota com moldura dupla, etiqueta da campanha, data e (se houver) a sessão a que pertence. */
export function NotaCard({ nota, campanha, linhas = 2 }: { nota: Note; campanha?: string; linhas?: number }) {
  const { colors } = useTheme();
  const sessao = nota.sessionNumber ? `Sessão ${nota.sessionNumber}` : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[nota.title, campanha, sessao].filter(Boolean).join(', ')} onPress={() => router.push(`/notas/${nota.id}`)}
      style={({ pressed }) => ({ borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.m, padding: 3, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ borderWidth: 1, borderColor: colors.borda.marca, borderRadius: radius.m - 3, backgroundColor: colors.superficie.cartao, padding: spacing.s, gap: spacing.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs }}>
          <View style={{ backgroundColor: colors.superficie.marca, borderRadius: radius.pill, paddingHorizontal: spacing.xs, paddingVertical: 2, flexShrink: 1 }}>
            <Text variant="corpo/xs" tone="sobreMarca" style={{ fontFamily: fonts.textoMedium }} numberOfLines={1}>{campanha ?? 'Pessoal'}</Text>
          </View>
          <Text variant="corpo/xs" tone="secundario">{dataCurta(nota.updatedAt)}</Text>
        </View>
        <Text variant="nome/m" numberOfLines={1}>{nota.title}</Text>
        {nota.body ? <Text variant="corpo/s" tone="secundario" numberOfLines={linhas}>{nota.body}</Text> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xxs }}>
          {sessao ? <Text variant="corpo/xs" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{sessao}</Text> : null}
          <ChevronRight size={16} color={colors.icone.marca} />
        </View>
      </View>
    </Pressable>
  );
}
