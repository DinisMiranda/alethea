import { useEffect, useRef, useState, type ReactElement } from 'react';
import { FlatList, Platform, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { indiceDe } from '@/lib/rolagem';
import { IconButton } from './ui';

type Props<T> = {
  dados: T[];
  largura: number;
  render: (item: T) => ReactElement;
  chave: (item: T) => string;
  label: string;
};

const web = Platform.OS === 'web';
// No browser, o snap faz-se por CSS (o react-native-web não suporta snapToInterval).
const snapWeb = (web ? { scrollSnapType: 'x mandatory' } : {}) as ViewStyle;
const itemWeb = (web ? { scrollSnapAlign: 'center' } : {}) as ViewStyle;

/**
 * Cartões na horizontal com snap: o ativo ao centro e os vizinhos a espreitar dos dois lados.
 * Na web (rato, sem swipe) mostra setas ‹ ›.
 */
export function Carrossel<T>({ dados, largura, render, chave, label }: Props<T>) {
  const lista = useRef<FlatList<T>>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [indice, setIndice] = useState(0);
  const [contentor, setContentor] = useState(0);
  const passo = largura + spacing.m;
  const margem = Math.max(spacing.xs, (contentor - largura) / 2);

  const ir = (i: number) => {
    const alvo = indiceDe(i * passo, passo, dados.length);
    lista.current?.scrollToOffset({ offset: alvo * passo, animated: true });
    setIndice(alvo);
  };
  const aoParar = (x: number) => setIndice(indiceDe(x, passo, dados.length));
  const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!web) return;
    const x = e.nativeEvent.contentOffset.x;
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => aoParar(x), 100);
  };
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  return (
    <View accessibilityLabel={label} onLayout={(e) => setContentor(e.nativeEvent.layout.width)}>
      <FlatList
        ref={lista}
        data={dados}
        horizontal
        keyExtractor={chave}
        showsHorizontalScrollIndicator={false}
        snapToInterval={passo}
        decelerationRate="fast"
        style={snapWeb}
        contentContainerStyle={{ gap: spacing.m, paddingHorizontal: margem }}
        getItemLayout={(_, i) => ({ length: passo, offset: passo * i, index: i })}
        onMomentumScrollEnd={(e) => aoParar(e.nativeEvent.contentOffset.x)}
        onScroll={aoRolar}
        scrollEventThrottle={16}
        renderItem={({ item }) => <View style={itemWeb}>{render(item)}</View>}
      />
      {web && dados.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.s, marginTop: spacing.s }}>
          <IconButton Icon={ChevronLeft} label="Anterior" onPress={() => ir(indice - 1)} />
          <IconButton Icon={ChevronRight} label="Seguinte" onPress={() => ir(indice + 1)} />
        </View>
      ) : null}
    </View>
  );
}
