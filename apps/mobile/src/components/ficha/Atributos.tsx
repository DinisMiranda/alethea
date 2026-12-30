import { Pressable, View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Hexagono } from '@/components/Hexagono';
import { Rotulo, Text } from '@/components/ui';
import { notacaoAtributo } from '@/lib/ficha';
import { catalogoDe, type Sistema } from '@/lib/sistemas';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';
import { Marcas } from './Recursos';

/** Sem onLancar (ficha de outro jogador, resumo do assistente) os atributos só se leem. */
type Props = { sistema: Sistema; atributos: Record<string, number>; onLancar?: (nome: string) => void };

/** Os atributos na notação de cada sistema. Tocar lança um teste só com o atributo. */
export function AtributosFicha({ sistema, atributos, onLancar }: Props) {
  const { classe } = useLayout();
  const entradas = ordenar(sistema, atributos);
  // A grelha 3×3 (Físicos, Sociais, Mentais) só serve os 9 atributos do livro; uma mesa que os mudou usa a lista.
  if (sistema.id === 'vtm5' && sistema.atributos.length === 9 && sistema.atributos.every((a, i) => a.id === catalogoDe('vtm5').atributos[i].id)) {
    return <AtributosPontos sistema={sistema} entradas={entradas} onLancar={onLancar} />;
  }
  if (sistema.id === 'coc7') return <AtributosPercentagem entradas={entradas} onLancar={onLancar} />;
  // Cinco cabem numa fila; seis ficam em duas de três. Assim nenhum atributo fica sozinho na segunda linha.
  const cinco = entradas.length === 5;
  const larguraFila = entradas.length === 6 && classe === 'compacto' ? 58 * 3 + spacing.xl * 2 : undefined;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'center', maxWidth: larguraFila, rowGap: spacing.s, columnGap: larguraFila ? spacing.xl : cinco ? spacing.xxs : spacing.s }}>
      {entradas.map(([nome, v]) => {
        const n = notacaoAtributo(sistema.id, v);
        return (
          <Pressable key={nome} accessibilityLabel={`${onLancar ? 'Lançar ' : ''}${nomeDe(sistema, nome)}, ${n.grande}${n.pequeno ? `, pontuação ${n.pequeno}` : ''}`}
            {...toque(onLancar, nome)} style={({ pressed }) => ({ alignItems: 'center', gap: spacing.xxs, minWidth: cinco ? 52 : 58, opacity: pressed ? 0.7 : 1 })}>
            <Hexagono value={n.grande} size={cinco ? 52 : 58} />
            <Text variant="corpo/s" style={{ fontFamily: fonts.textoBold }}>{nome}</Text>
            {n.pequeno ? <Text variant="corpo/xs" tone="secundario">{n.pequeno}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tocável só quando há onLancar; sem ele, o leitor de ecrã lê texto em vez de botão. */
const toque = (onLancar: ((n: string) => void) | undefined, nome: string) =>
  onLancar ? { accessibilityRole: 'button' as const, onPress: () => onLancar(nome) } : { accessibilityRole: 'text' as const, disabled: true };

const nomeDe = (s: Sistema, id: string) => s.atributos.find((a) => a.id === id)?.nome ?? id;

/** Pela ordem do catálogo; os atributos que o catálogo não conhece vão no fim. */
function ordenar(s: Sistema, atributos: Record<string, number>): [string, number][] {
  const ids = s.atributos.map((a) => a.id);
  const conhecidos = ids.filter((id) => id in atributos).map((id) => [id, atributos[id]] as [string, number]);
  return [...conhecidos, ...Object.entries(atributos).filter(([k]) => !ids.includes(k))];
}

/** Vampiro: Físicos, Sociais e Mentais em três colunas, cada atributo com cinco pontos. */
function AtributosPontos({ sistema, entradas, onLancar }: { sistema: Sistema; entradas: [string, number][]; onLancar?: (n: string) => void }) {
  const grupos = [['Físicos', 0], ['Sociais', 3], ['Mentais', 6]] as const;
  const conhecidos = sistema.atributos.map((a) => a.id);
  const outros = entradas.filter(([k]) => !conhecidos.includes(k));
  const mapa = Object.fromEntries(entradas);
  const linha = ([nome, v]: [string, number]) => (
    <Pressable key={nome} accessibilityLabel={`${onLancar ? 'Lançar ' : ''}${nomeDe(sistema, nome)}, ${v} de 5`} {...toque(onLancar, nome)}
      style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, opacity: pressed ? 0.7 : 1 })}>
      <Text variant="corpo/s" style={{ fontFamily: fonts.textoBold, width: 34 }}>{nome}</Text>
      <Marcas forma="pontos" atual={v} maximo={5} chave={nome} />
    </Pressable>
  );
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', gap: spacing.s }}>
        {grupos.map(([titulo, i]) => (
          <View key={titulo} style={{ flex: 1, minWidth: 0 }}>
            <Rotulo>{titulo}</Rotulo>
            {sistema.atributos.slice(i, i + 3).flatMap((a) => (a.id in mapa ? [linha([a.id, mapa[a.id]])] : []))}
          </View>
        ))}
      </View>
      {outros.map(linha)}
    </View>
  );
}

/** Cthulhu: valor em grande e, por baixo, metade e um quinto (sucesso difícil e extremo). */
function AtributosPercentagem({ entradas, onLancar }: { entradas: [string, number][]; onLancar?: (n: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
      {entradas.map(([nome, v]) => (
        <Pressable key={nome} accessibilityLabel={`${onLancar ? 'Lançar ' : ''}${nome}, ${v} por cento; difícil ${Math.floor(v / 2)}, extremo ${Math.floor(v / 5)}`}
          {...toque(onLancar, nome)}
          style={({ pressed }) => ({ width: '23%', flexGrow: 1, minWidth: 68, alignItems: 'center', paddingTop: spacing.xxs, borderWidth: 1,
            borderColor: colors.borda.subtil, borderRadius: radius.s, opacity: pressed ? 0.7 : 1 })}>
          <Text variant="nome/s">{v}</Text>
          <Text variant="corpo/xs" style={{ fontFamily: fonts.textoBold }}>{nome}</Text>
          <View style={{ flexDirection: 'row', alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: colors.borda.subtil, marginTop: spacing.xxs }}>
            <Text variant="corpo/xs" tone="secundario" align="center" style={{ flex: 1 }}>½ {Math.floor(v / 2)}</Text>
            <Text variant="corpo/xs" tone="secundario" align="center" style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: colors.borda.subtil }}>⅕ {Math.floor(v / 5)}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
