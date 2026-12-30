import { Pressable, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { LADOS } from '@/lib/dados/expressao';
import { useTheme } from '@/theme';
import { Text } from '../ui';
import { GlifoDado } from './GlifoDado';
import { estado } from '@/lib/estadoAcessivel';

/**
 * Prateleira dos dados: tocar junta um dado à mão; toque longo (ou botão direito, na web) tira um.
 * Com um teste da ficha fica bloqueada: a ficha é que decide os dados.
 */
export function Prateleira({ contar, onJuntar, bloqueada }: { contar: (lados: number) => number; onJuntar: (lados: number, delta: 1 | -1) => void; bloqueada?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {LADOS.map((l) => {
        const n = bloqueada ? 0 : contar(l);
        return (
          <Pressable key={l} disabled={bloqueada} onPress={() => onJuntar(l, 1)} onLongPress={() => n && onJuntar(l, -1)} delayLongPress={500}
            // Na web, o botão direito tira um dado.
            {...({ onContextMenu: (e: { preventDefault: () => void }) => { e.preventDefault(); if (n) onJuntar(l, -1); } } as object)}
            accessibilityRole="button" {...estado({ disabled: !!bloqueada })}
            accessibilityLabel={`Juntar um d${l}${n ? `, ${n} na mão` : ''}`}
            accessibilityHint={n ? 'Toque longo tira um' : undefined}
            accessibilityActions={n ? [{ name: 'decrement', label: `Tirar um d${l}` }] : undefined}
            onAccessibilityAction={(e) => e.nativeEvent.actionName === 'decrement' && onJuntar(l, -1)}
            style={({ pressed }) => ({ width: 44, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, opacity: bloqueada ? 0.35 : pressed ? 0.6 : 1 })}>
            <View>
              <GlifoDado lados={l} size={28} color={colors.icone.marca} fundo={colors.superficie.fundo} />
              {n ? (
                <View style={{ position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, paddingHorizontal: spacing.xxs, borderRadius: radius.pill, backgroundColor: colors.superficie.marca, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="corpo/xs" style={{ fontFamily: fonts.textoBold, color: colors.texto.sobreMarca, lineHeight: 14 }}>{n}</Text>
                </View>
              ) : null}
            </View>
            <Text variant="botao">d{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
