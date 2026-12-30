import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { bonito } from '@/lib/dados/expressao';
import { detalheTexto } from '@/lib/dados/mao';
import { useFormulas, useRolls } from '@/lib/queries';
import { haQuanto } from '@/lib/tempo';
import { useTheme } from '@/theme';
import { Chip, Segmented, Text } from '../ui';

/** Histórico e fórmulas guardadas. Tocar num lançamento ou numa fórmula põe a expressão na mão. */
export function Registo({ onEscolher, bloqueado }: { onEscolher: (expressao: string) => void; bloqueado?: boolean }) {
  const { colors } = useTheme();
  const [aba, setAba] = useState<'historico' | 'formulas'>('historico');
  const historico = useRolls();
  const formulas = useFormulas();

  const vazio = (texto: string) => <Text variant="corpo/s" tone="secundario" style={{ paddingVertical: spacing.s }}>{texto}</Text>;

  return (
    <View style={{ flex: 1, gap: spacing.s }}>
      <Segmented papel="tabs" value={aba} onChange={setAba}
        options={[{ value: 'historico', label: 'Histórico' }, { value: 'formulas', label: 'Fórmulas' }]} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing.l }}>
        {aba === 'historico' ? (
          historico.isError && !historico.data ? vazio('Não foi possível carregar o histórico.')
            : !historico.data?.length ? vazio(historico.isLoading ? 'A carregar…' : 'Ainda não lançaste nenhum dado.')
              : historico.data.map((r) => (
                <Pressable key={r.id} disabled={bloqueado} onPress={() => onEscolher(r.expression)}
                  accessibilityRole="button" accessibilityLabel={`${r.label ?? bonito(r.expression)}: ${r.total}. ${r.local ? 'Lançado sem ligação, só tu vês. ' : ''}${haQuanto(r.createdAt)}. Pôr na mão outra vez`}
                  style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.6 : 1 })}>
                  <Text variant="titulo/m" tone="marca" align="center" style={{ minWidth: 44 }}>{r.total}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="corpo/m" numberOfLines={1}>{r.label ?? bonito(r.expression)}</Text>
                    <Text variant="corpo/xs" tone="secundario" numberOfLines={1}>{r.label ? `${bonito(r.expression)} · ` : ''}{detalheTexto(r)}</Text>
                    {r.local ? <Text variant="corpo/xs" tone="aviso">Sem ligação: só tu vês</Text> : null}
                  </View>
                  <Text variant="corpo/xs" tone="secundario">{haQuanto(r.createdAt)}</Text>
                </Pressable>
              ))
        ) : formulas.isError && !formulas.data ? vazio('Não foi possível carregar as fórmulas.')
          : !formulas.data?.length ? vazio(formulas.isLoading ? 'A carregar…' : 'Guarda um lançamento com o marcador ao lado de Lançar.')
            : formulas.data.map((f) => (
              <View key={f.id} style={{ gap: spacing.xs, paddingVertical: spacing.s, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
                <Text variant="nome/s">{f.name}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {Object.entries(f.versions).map(([v, e]) => (
                    <Chip key={v} label={`${v} · ${e}`} onPress={bloqueado ? undefined : () => onEscolher(e)} />
                  ))}
                </View>
              </View>
            ))}
      </ScrollView>
    </View>
  );
}
