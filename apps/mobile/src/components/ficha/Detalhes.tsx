import { ScrollView, useWindowDimensions, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Button, Sheet, Text } from '@/components/ui';
import type { Ritual, Weapon } from '@/lib/types';
import { useTheme } from '@/theme';

/** Etiqueta escura do detalhe ("Ritual", "1.º círculo", "Impacto"). */
function Etiqueta({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ borderRadius: radius.pill, paddingHorizontal: spacing.xs, paddingVertical: 2, backgroundColor: colors.superficie.fundo }}>
      <Text variant="corpo/s">{children}</Text>
    </View>
  );
}

const Etiquetas = ({ textos }: { textos: (string | undefined)[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xs }}>
    {textos.filter((t) => !!t).map((t) => <Etiqueta key={t}>{t!}</Etiqueta>)}
  </View>
);

/** Valor em destaque com o nome por cima ("Normal 2d8+2", "Dano 1d8+16"). */
function Valor({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View accessible accessibilityLabel={`${rotulo}: ${valor}`} style={{ alignItems: 'center' }}>
      <Text variant="corpo/s">{rotulo}</Text>
      <Text variant="corpo/l" style={{ fontFamily: fonts.textoBold }}>{valor}</Text>
    </View>
  );
}

const Valores = ({ pares }: { pares: [string, string][] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.l, rowGap: spacing.xs }}>
    {pares.map(([r, v]) => <Valor key={r} rotulo={r} valor={v} />)}
  </View>
);

/** Detalhe de um ritual (Figma 661:29881): versões, custo e texto inteiro. Sem onLancar só se lê. */
export function RitualSheet({ ritual: r, onClose, onLancar, onTirar }: { ritual: Ritual; onClose: () => void; onTirar?: () => void; onLancar?: (versao: string, expressao: string) => void }) {
  const { height } = useWindowDimensions();
  const versoes = Object.entries(r.formulas ?? {});
  return (
    <Sheet visible title={r.nome} onClose={onClose}>
      <Etiquetas textos={['Ritual', r.circulo ? `${r.circulo}.º círculo` : undefined, r.custo ? `Custo: ${r.custo}` : undefined]} />
      {versoes.length ? <Valores pares={versoes} /> : null}
      <ScrollView style={{ maxHeight: height * 0.35, flexGrow: 0 }}>
        <Text variant="corpo/m" tone={r.descricao ? 'principal' : 'secundario'}>{r.descricao || 'Este ritual ainda não tem descrição.'}</Text>
      </ScrollView>
      {onLancar ? versoes.map(([versao, expressao], i) => (
        <Button key={versao} label={`Lançar ${versao}`} variant={i === 0 ? 'primario' : 'contorno'} size="m" onPress={() => onLancar(versao, expressao)} />
      )) : null}
      {onTirar ? <Button label="Tirar da ficha" variant="suave" size="m" onPress={onTirar} /> : null}
    </Sheet>
  );
}

/** Detalhe de uma arma (Figma 661:30181): dano, crítico, alcance e tipo. */
export function ArmaSheet({ arma: w, onClose, onLancar, onTirar }: { arma: Weapon; onClose: () => void; onTirar?: () => void; onLancar?: (dano: string) => void }) {
  const pares = ([['Dano', w.dano], ['Crítico', w.critico], ['Alcance', w.alcance]] as const).flatMap(([r, v]) => (v ? [[r, v] as [string, string]] : []));
  const { dano } = w;
  return (
    <Sheet visible title={w.nome} onClose={onClose}>
      <Etiquetas textos={['Arma', w.tipo]} />
      {pares.length ? <Valores pares={pares} /> : <Text variant="corpo/m" tone="secundario" align="center">Esta arma ainda não tem dados.</Text>}
      {onLancar && dano ? <Button label="Lançar o dano" size="m" onPress={() => onLancar(dano)} /> : null}
      {onTirar ? <Button label="Tirar da ficha" variant="suave" size="m" onPress={onTirar} /> : null}
    </Sheet>
  );
}
