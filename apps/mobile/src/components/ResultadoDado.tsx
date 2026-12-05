import { View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import type { Roll } from '@/lib/types';
import { Button, Sheet, Text } from './ui';

/** Explica de onde veio o total: "2d20kh1 [14, 7] fica 14 · +5". */
export function detalhe(roll: Roll) {
  return (roll.detail.terms ?? [])
    .map((t) => {
      const sign = t.sign < 0 ? '−' : '';
      if (t.rolls.length) {
        const kept = t.kept.length && t.kept.length !== t.rolls.length ? ` fica ${t.kept.join(', ')}` : '';
        return `${sign}${t.expression.replace(/^[+-]/, '')} [${t.rolls.join(', ')}]${kept}`;
      }
      return `${sign || '+'}${t.value}`;
    })
    .join(' · ');
}

/** Resultado de um lançamento: total grande, expressão e os dados que saíram. */
export function ResultadoDado({ roll, onClose, onAgain }: { roll: Roll | null; onClose: () => void; onAgain?: () => void }) {
  return (
    <Sheet visible={!!roll} title={roll?.label ?? 'Resultado'} onClose={onClose}>
      {roll ? (
        <View style={{ alignItems: 'center', gap: spacing.xs }} accessibilityLiveRegion="assertive">
          <Text tone="marca" accessibilityLabel={`Saiu ${roll.total}`} style={{ fontFamily: fonts.gotica, fontSize: 96, lineHeight: 104 }}>{roll.total}</Text>
          <Text variant="corpo/m">{roll.expression}</Text>
          <Text variant="corpo/s" tone="secundario" align="center">{detalhe(roll)}</Text>
        </View>
      ) : null}
      {onAgain ? <Button label="Lançar outra vez" size="m" onPress={onAgain} /> : null}
      <Button label="Fechar" variant="contorno" size="m" onPress={onClose} />
    </Sheet>
  );
}
