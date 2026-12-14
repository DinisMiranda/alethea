import { View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { type DadoDef, rotulo, valorDaFace } from '@/lib/dados/mao';
import { useTheme } from '@/theme';
import { Text } from '../ui';
import { GlifoDado } from './GlifoDado';

/** Mesa sem 3D (sem WebGL): as silhuetas dos dados, com o valor quando já há resultado. */
export function Mesa2D({ dados }: { dados: DadoDef[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: spacing.m, padding: spacing.l }}>
      {dados.map((d, i) => {
        const fome = d.cor === 'fome';
        const lados = d.variante === 'normal' ? Number(d.tipo.slice(1)) : 100;
        const cor = fome ? colors.dado.fome.corpo : d.descartado ? colors.texto.secundario : colors.icone.marca;
        return (
          <View key={i} style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center', opacity: d.descartado ? 0.5 : 1 }}>
            <View style={{ position: 'absolute' }}>
              <GlifoDado lados={lados} size={64} color={cor} fundo={colors.mesa.feltro} />
            </View>
            {d.valor !== undefined ? (
              <Text variant="corpo/l" style={{ fontFamily: fonts.textoBold, color: fome ? colors.dado.fome.corpo : colors.texto.principal, textDecorationLine: d.descartado ? 'line-through' : 'none' }}>
                {rotulo(d.variante, valorDaFace(d.variante, d.valor))}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
