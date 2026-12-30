import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { duration, fonts, spacing } from '@alethea/tokens';
import { bonito } from '@/lib/dados/expressao';
import { chipsDoRoll } from '@/lib/dados/mao';
import { textoGrau } from '@/lib/ficha';
import type { Roll } from '@/lib/types';
import { useTheme } from '@/theme';
import { Button, Text } from '../ui';
import type { EstadoMesa } from './motor';

const DICA: Partial<Record<EstadoMesa, string>> = {
  agarrado: 'Solta para atirar: quanto mais rápido o gesto, mais longe vão',
  'a-espera': 'A lançar…',
  'a-rolar': 'A rolar…',
};

/** Faixa no topo da mesa: o que está na mão, o resultado (total, grau e cada dado) ou o erro. */
export function Placa({ estado, roll, mao, dica, erro, foraDaMesa, onTentar, reduzir }: {
  estado: EstadoMesa; roll: Roll | null; mao: string; dica: string; erro: string | null; foraDaMesa: number; onTentar: () => void; reduzir: boolean;
}) {
  const { colors } = useTheme();
  const caixa = { minHeight: 112, paddingHorizontal: spacing.m, paddingVertical: spacing.s, flexDirection: 'row' as const, alignItems: 'center' as const, gap: spacing.m };

  if (erro) {
    return (
      <View style={caixa}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <Text variant="titulo/xs" tone="perigo">Não foi lançado</Text>
          <Text variant="corpo/s" tone="secundario">{erro} Os dados voltaram para a mão.</Text>
        </View>
        <Button label="Tentar outra vez" variant="contorno" size="m" onPress={onTentar} style={{ width: undefined, paddingHorizontal: spacing.m }} />
      </View>
    );
  }

  if (estado === 'resultado' && roll) {
    const r = roll.detail.resultado, g = textoGrau(r?.grau), pool = r?.modo === 'pool';
    const sufixo = pool ? (roll.total === 1 ? ' sucesso' : ' sucessos') : '';
    const alvo = r?.alvo !== undefined ? (r.modo === 'd100' ? ` · alvo ${r.alvo}` : pool ? ` · precisavas de ${r.alvo}` : ` · CD ${r.alvo}`) : '';
    const linha = `${roll.label ? `${roll.label} · ` : ''}${bonito(roll.expression)}${pool && r?.fome?.length ? `, ${r.fome.length} de Fome` : ''}`;
    return (
      <Animated.View key={roll.id} entering={reduzir ? undefined : FadeInDown.duration(duration.base)} style={caixa}>
        <Text variant="numero/l" tone="marca" style={{ minWidth: 56, textAlign: 'center', lineHeight: 96 }}>{roll.total}</Text>
        <View style={{ flex: 1, minWidth: 0, gap: spacing.xxs }}>
          {g ? (
            <Text variant="titulo/xs" tone={g.tom}>
              {g.texto}<Text variant="corpo/s" tone="secundario">{pool ? ` · ${roll.total}${sufixo}` : ''}{alvo}</Text>
            </Text>
          ) : null}
          <Text variant={g ? 'corpo/s' : 'corpo/l'} tone={g ? 'secundario' : 'principal'} numberOfLines={2}>{linha}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxs, alignItems: 'center' }}>
            {chipsDoRoll(roll).map((c, i) => 'constante' in c ? (
              <Text key={i} variant="corpo/s" tone="secundario" style={{ fontFamily: fonts.textoSemiBold, paddingHorizontal: spacing.xxs }}>{c.texto}</Text>
            ) : (
              <View key={i} style={{
                minWidth: 28, height: 28, paddingHorizontal: spacing.xxs, borderRadius: 4, alignItems: 'center', justifyContent: 'center',
                borderWidth: c.dez ? 2 : 1, borderStyle: c.fora ? 'dashed' : 'solid',
                borderColor: c.fome ? colors.dado.fome.corpo : c.dez ? colors.borda.marca : colors.borda.subtil,
                backgroundColor: c.fome ? colors.dado.fome.corpo : 'transparent',
              }}>
                <Text variant="corpo/s" style={{
                  fontFamily: fonts.textoBold, textDecorationLine: c.fora ? 'line-through' : 'none',
                  color: c.fome ? colors.dado.fome.tinta : c.fora ? colors.texto.secundario : colors.texto.principal,
                }}>{c.texto}</Text>
              </View>
            ))}
          </View>
          {roll.local ? <Text variant="corpo/xs" tone="aviso">Lançado sem ligação: só tu vês.</Text> : null}
          {foraDaMesa ? <Text variant="corpo/xs" tone="secundario">+{foraDaMesa} dados só no resultado</Text> : null}
        </View>
      </Animated.View>
    );
  }

  if (!mao) {
    return (
      <View style={caixa}>
        <Text variant="corpo/m" tone="secundario" style={{ flex: 1, maxWidth: 360 }}>Escolhe os dados em baixo. Depois toca na mesa para lançar, ou agarra-os e atira.</Text>
      </View>
    );
  }

  return (
    <View style={caixa}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Text variant="rotulo" tone="marca">Na mão</Text>
        <Text variant="titulo/m" style={{ lineHeight: 32 }}>{mao}</Text>
        <Text variant="corpo/s" tone="secundario">{DICA[estado] ?? dica}</Text>
      </View>
    </View>
  );
}
