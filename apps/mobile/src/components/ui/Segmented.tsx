import { Pressable, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';
import { estado } from '@/lib/estadoAcessivel';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  /** 'separado': botões de 44 (filtros de C1). 'contido': trilho em pílula (P2, P4, P12). */
  variant?: 'separado' | 'contido';
  label?: string;
  /** No 'contido': 'tabs' quando troca o conteúdo da página (A mesa / O jogo), 'opcoes' quando é uma escolha. */
  papel?: 'opcoes' | 'tabs';
};

/** Escolha em segmentos: o ativo fica com o fundo da marca. */
export function Segmented<T extends string>({ options, value, onChange, variant = 'separado', label, papel = 'opcoes' }: Props<T>) {
  const { colors } = useTheme();
  if (variant === 'contido') {
    return (
      <View accessibilityRole={papel === 'tabs' ? 'tablist' : 'radiogroup'} accessibilityLabel={label}
        style={{ flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.superficie.campo }}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable key={o.value} accessibilityRole={papel === 'tabs' ? 'tab' : 'radio'}
              {...estado(papel === 'tabs' ? { selected: active } : { checked: active })} onPress={() => onChange(o.value)}
              style={({ pressed }) => ({
                flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs,
                backgroundColor: active ? colors.superficie.marca : 'transparent', opacity: pressed ? 0.8 : 1,
              })}>
              <Text variant="corpo/s" tone={active ? 'sobreMarca' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }} numberOfLines={1}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', gap: spacing.xs }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" {...estado({ selected: active })} onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              flex: 1, minHeight: 44, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center',
              backgroundColor: active ? colors.superficie.marca : colors.superficie.campo, opacity: pressed ? 0.8 : 1,
            })}>
            <Text variant="corpo/m" tone={active ? 'sobreMarca' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
