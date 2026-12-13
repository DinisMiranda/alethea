import { View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { textoGrau } from '@/lib/ficha';
import type { Roll } from '@/lib/types';
import { useTheme } from '@/theme';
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

/** Vampiro: cada dado num quadrado com a face; os de Fome a vermelho, os 10 com contorno dourado. */
function DadosPool({ normais, fome }: { normais: number[]; fome: number[] }) {
  const { colors } = useTheme();
  const dado = (v: number, deFome: boolean, i: number) => (
    <View key={`${deFome ? 'f' : 'n'}${i}`} style={{ width: 32, height: 32, borderRadius: 4, alignItems: 'center', justifyContent: 'center',
      borderWidth: v === 10 ? 2 : 1,
      borderColor: deFome && v === 1 ? colors.texto.perigo : v === 10 ? colors.borda.marca : deFome ? colors.fixa.vermelhoDado : colors.borda.subtil,
      backgroundColor: deFome ? colors.fixa.vermelhoDado : 'transparent' }}>
      <Text variant="corpo/s" style={{ fontFamily: fonts.textoBold, color: deFome ? colors.fixa.branco : v >= 6 ? colors.texto.principal : colors.texto.secundario }}>{v}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xxs }}
      accessibilityLabel={`Dados: ${normais.join(', ')}${fome.length ? `; de Fome: ${fome.join(', ')}` : ''}`}>
      {normais.map((v, i) => dado(v, false, i))}
      {fome.map((v, i) => dado(v, true, i))}
    </View>
  );
}

/** Resultado de um lançamento: total grande, grau por extenso (testes da ficha) e os dados que saíram. */
export function ResultadoDado({ roll, onClose, onAgain }: { roll: Roll | null; onClose: () => void; onAgain?: () => void }) {
  const r = roll?.detail.resultado;
  const grau = textoGrau(r?.grau);
  const pool = r?.modo === 'pool';
  const termos = roll?.detail.terms ?? [];
  const lido = roll
    ? (pool ? `${roll.total} ${roll.total === 1 ? 'sucesso' : 'sucessos'}` : `Saiu ${roll.total}`) + (grau ? `: ${grau.texto}` : '')
      + (pool ? '' : `. ${roll.expression}. ${detalhe(roll)}`)
    : '';
  return (
    <Sheet visible={!!roll} title={roll?.label ?? 'Resultado'} onClose={onClose}>
      {roll ? (
        <View style={{ alignItems: 'center', gap: spacing.xs }} accessibilityLiveRegion="assertive" accessible accessibilityLabel={lido}>
          <Text variant="numero/l" tone="marca">{roll.total}</Text>
          {pool ? <Text variant="corpo/m">{roll.total === 1 ? 'sucesso' : 'sucessos'}</Text> : null}
          {grau ? (
            <Text variant="titulo/xs" tone={grau.tom} align="center">{grau.destaque ? `◆ ${grau.texto} ◆` : grau.texto}</Text>
          ) : null}
          {r?.alvo !== undefined && r.modo === 'd100' ? (
            <Text variant="corpo/s" tone="secundario">alvo {r.alvo} · difícil {Math.floor(r.alvo / 2)} · extremo {Math.floor(r.alvo / 5)}</Text>
          ) : r?.alvo !== undefined ? (
            <Text variant="corpo/s" tone="secundario">{pool ? `precisavas de ${r.alvo}` : `dificuldade ${r.alvo}`}</Text>
          ) : null}
          {pool ? <DadosPool normais={termos[0]?.rolls ?? []} fome={r?.fome ?? []} /> : (
            <>
              <Text variant="corpo/m">{roll.expression}</Text>
              <Text variant="corpo/s" tone="secundario" align="center">{detalhe(roll)}</Text>
            </>
          )}
        </View>
      ) : null}
      {onAgain ? <Button label="Lançar outra vez" size="m" onPress={onAgain} /> : null}
      <Button label="Fechar" variant="contorno" size="m" onPress={onClose} />
    </Sheet>
  );
}
