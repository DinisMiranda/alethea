import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './Text';
import { estado } from '@/lib/estadoAcessivel';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  metaTone?: 'marca' | 'secundario' | 'sucesso';
  chevron?: boolean;
  right?: ReactNode;
  onPress?: () => void;
  /** 'perigo' para ações destrutivas (Terminar sessão, Eliminar conta). */
  titleTone?: 'principal' | 'marca' | 'perigo';
  /** Linha sem backend ainda: fica esbatida, não tocável e com a etiqueta "Em breve". */
  emBreve?: boolean;
  accessibilityRole?: 'button' | 'switch' | 'radio';
  accessibilityState?: { selected?: boolean; checked?: boolean };
  accessibilityLabel?: string;
  /** Barra de revisão na margem (mudança da mesa, como num manual revisto). */
  revisto?: boolean;
  /** Esbatida mas tocável (um item escondido que se pode mostrar outra vez). */
  esbatido?: boolean;
};

/** Linha de lista do DS2: título, linha de apoio, estado à direita e divisor subtil por baixo. */
export function ListRow({ title, subtitle, meta, metaTone = 'marca', chevron, right, onPress, titleTone = 'principal', emBreve, accessibilityRole, accessibilityState, accessibilityLabel, revisto, esbatido }: Props) {
  const { colors } = useTheme();
  const tocavel = !!onPress && !emBreve;
  return (
    <Pressable accessibilityRole={tocavel ? (accessibilityRole ?? 'button') : undefined} {...estado({ ...accessibilityState, disabled: emBreve })} accessibilityLabel={accessibilityLabel}
      accessibilityHint={emBreve ? 'Ainda não disponível' : undefined} onPress={onPress} disabled={!tocavel}
      style={({ pressed }) => ({
        opacity: emBreve || esbatido ? (pressed ? 0.35 : 0.5) : pressed ? 0.7 : 1,
        ...(revisto ? { borderLeftWidth: 2, borderLeftColor: colors.borda.marca, paddingLeft: spacing.s } : {}),
        minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xxs, paddingVertical: spacing.xs,
        borderBottomWidth: 1, borderBottomColor: colors.borda.subtil,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="corpo/m" tone={titleTone} style={titleTone !== 'principal' ? { fontFamily: fonts.textoSemiBold } : undefined} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text variant="corpo/s" tone="secundario" numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {meta ? (
        <Text variant="corpo/s" tone={metaTone} numberOfLines={1} style={{ maxWidth: '50%', fontFamily: metaTone === 'secundario' ? fonts.textoLight : fonts.textoSemiBold, fontStyle: metaTone === 'secundario' ? 'italic' : 'normal' }}>{meta}</Text>
      ) : null}
      {emBreve ? <Text variant="corpo/xs" tone="secundario" style={{ fontFamily: fonts.textoSemiBold }}>Em breve</Text> : right}
      {chevron && !emBreve ? <ChevronRight size={20} color={colors.icone.principal} /> : null}
    </Pressable>
  );
}
