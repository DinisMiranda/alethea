import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Hexagono } from '@/components/Hexagono';
import { detalhe, ResultadoDado } from '@/components/ResultadoDado';
import { Button, Header, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { keys, useApiMutation, useRolls } from '@/lib/queries';
import type { Roll } from '@/lib/types';
import { useTheme } from '@/theme';

/** Ordem do arco do Figma (Menu dos Dados · v2): d20 ao centro e em destaque. */
const ARCO = [4, 6, 20, 8, 12] as const;
const OUTROS = [10, 100] as const;

function DadoBotao({ lados, destaque, onPress }: { lados: number; destaque?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const size = destaque ? 80 : 60;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Lançar d${lados}`} onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center', backgroundColor: destaque ? colors.superficie.marca : 'transparent' }}>
        <Hexagono value={lados} size={size * 0.62} chevrons filled={destaque} />
      </View>
      <Text variant="corpo/xs" style={{ fontFamily: fonts.textoBold }}>d{lados}</Text>
    </Pressable>
  );
}

/** Dados: escolher o dado (ou escrever uma expressão), ver o resultado e o histórico. */
export default function Dados() {
  const { colors } = useTheme();
  const [quantidade, setQuantidade] = useState(1);
  const [expressao, setExpressao] = useState('');
  const [ultimo, setUltimo] = useState<{ roll: Roll; expression: string } | null>(null);
  const historico = useRolls();
  const rolar = useApiMutation((expression: string) => api<Roll>('/dice/rolls', { method: 'POST', json: { expression } }), [keys.rolls]);

  const lancar = (expression: string) => rolar.mutate(expression, { onSuccess: (roll) => setUltimo({ roll, expression }) });
  const erro = rolar.error instanceof ApiError ? rolar.error.message : undefined;

  return (
    <Screen>
      <Header title="Dados" />
      <Rotulo>Últimos lançamentos</Rotulo>
      <FlatList
        style={{ flex: 1, marginTop: spacing.xs }}
        data={historico.data ?? []}
        keyExtractor={(r) => r.id}
        ListEmptyComponent={<Text variant="corpo/s" tone="secundario">{historico.isError ? 'Não foi possível carregar o histórico.' : 'Ainda não lançaste nenhum dado.'}</Text>}
        renderItem={({ item }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
            <Text tone="marca" style={{ fontFamily: fonts.gotica, fontSize: 30, minWidth: 48, textAlign: 'center' }}>{item.total}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="corpo/m" numberOfLines={1}>{item.label ?? item.expression}</Text>
              <Text variant="corpo/xs" tone="secundario" numberOfLines={1}>{detalhe(item)}</Text>
            </View>
          </View>
        )}
      />

      <View style={{ paddingVertical: spacing.m, gap: spacing.m }}>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Text variant="titulo/m" style={{ fontFamily: fonts.goticaSemiBold }}>Escolhe o dado</Text>
          <Text variant="corpo/xs" tone="secundario">Toca num dado para rolar</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {ARCO.map((l, i) => (
            <View key={l} style={{ marginBottom: [0, 24, 40, 24, 0][i] }}>
              <DadoBotao lados={l} destaque={l === 20} onPress={() => lancar(`${quantidade}d${l}`)} />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }} accessibilityLabel={`Quantidade: ${quantidade} dados`}>
            <Pressable accessibilityRole="button" accessibilityLabel="Menos um dado" hitSlop={10} disabled={quantidade <= 1} onPress={() => setQuantidade((q) => q - 1)}>
              <Minus size={20} color={quantidade <= 1 ? colors.icone.secundario : colors.icone.marca} />
            </Pressable>
            <Text variant="corpo/l">× {quantidade}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Mais um dado" hitSlop={10} disabled={quantidade >= 20} onPress={() => setQuantidade((q) => q + 1)}>
              <Plus size={20} color={colors.icone.marca} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.s }}>
            {OUTROS.map((l) => (
              <Pressable key={l} accessibilityRole="button" accessibilityLabel={`Lançar d${l}`} onPress={() => lancar(`${quantidade}d${l}`)}>
                <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>d{l}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <TextField label="Expressão" placeholder="Ex.: 2d8+2 ou 3d20kh1+5" autoCapitalize="none" autoCorrect={false}
              value={expressao} onChangeText={setExpressao} error={erro} onSubmitEditing={() => expressao.trim() && lancar(expressao.trim())} />
          </View>
        </View>
        <Button label="Lançar expressão" size="m" disabled={!expressao.trim()} loading={rolar.isPending} onPress={() => lancar(expressao.trim())} />
      </View>

      <ResultadoDado roll={ultimo?.roll ?? null} onClose={() => setUltimo(null)} onAgain={() => ultimo && lancar(ultimo.expression)} />
    </Screen>
  );
}
