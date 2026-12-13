import { useRef, useState, type ReactElement } from 'react';
import { FlatList, Platform, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { IconButton } from './ui';

type Props<T> = {
  dados: T[];
  largura: number;
  render: (item: T) => ReactElement;
  chave: (item: T) => string;
  label: string;
};

/**
 * Cartões na horizontal com snap: o ativo ao centro e os vizinhos a espreitar.
 * Na web (rato, sem swipe) mostra setas ‹ ›.
 */
export function Carrossel<T>({ dados, largura, render, chave, label }: Props<T>) {
  const lista = useRef<FlatList<T>>(null);
  const [indice, setIndice] = useState(0);
  const passo = largura + spacing.m;
  const ir = (i: number) => {
    const alvo = Math.max(0, Math.min(dados.length - 1, i));
    lista.current?.scrollToIndex({ index: alvo, animated: true });
    setIndice(alvo);
  };
  const aoParar = (e: NativeSyntheticEvent<NativeScrollEvent>) => setIndice(Math.round(e.nativeEvent.contentOffset.x / passo));

  return (
    <View accessibilityLabel={label}>
      <FlatList
        ref={lista}
        data={dados}
        horizontal
        keyExtractor={chave}
        showsHorizontalScrollIndicator={false}
        snapToInterval={passo}
        decelerationRate="fast"
        contentContainerStyle={{ gap: spacing.m, paddingHorizontal: spacing.xs }}
        getItemLayout={(_, i) => ({ length: passo, offset: passo * i, index: i })}
        onMomentumScrollEnd={aoParar}
        onScrollEndDrag={Platform.OS === 'web' ? aoParar : undefined}
        renderItem={({ item }) => render(item)}
      />
      {Platform.OS === 'web' && dados.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.s, marginTop: spacing.s }}>
          <IconButton Icon={ChevronLeft} label="Anterior" onPress={() => ir(indice - 1)} />
          <IconButton Icon={ChevronRight} label="Seguinte" onPress={() => ir(indice + 1)} />
        </View>
      ) : null}
    </View>
  );
}
