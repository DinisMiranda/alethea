import type { ReactElement } from 'react';
import { FlatList, View, type FlatListProps } from 'react-native';
import { spacing } from '@alethea/tokens';
import { useLayout } from '@/lib/useLayout';

type Celula<T> = { vazia: false; item: T } | { vazia: true; chave: string };

type Props<T> = Omit<FlatListProps<Celula<T>>, 'numColumns' | 'renderItem' | 'columnWrapperStyle' | 'data' | 'keyExtractor'> & {
  data: readonly T[] | undefined;
  keyExtractor: (item: T, index: number) => string;
  /** Colunas por classe de largura, ex.: { compacto: 1, medio: 2, largo: 3 }. */
  colunas: { compacto: number; medio?: number; largo?: number };
  renderItem: (item: T, index: number) => ReactElement | null;
  gap?: number;
};

/** Lista em grelha que muda de colunas com a largura (telemóvel, iPad, PC). */
export function Grelha<T>({ colunas, renderItem, keyExtractor, data, gap = spacing.s, contentContainerStyle, ...rest }: Props<T>) {
  const { escolher } = useLayout();
  const n = escolher(colunas);
  const itens = data ?? [];
  // A última linha incompleta leva células vazias, para os cartões terem todos a mesma largura.
  const vazios = n > 1 && itens.length ? (n - (itens.length % n)) % n : 0;
  const celulas: Celula<T>[] = [
    ...itens.map((item) => ({ vazia: false as const, item })),
    ...Array.from({ length: vazios }, (_, i) => ({ vazia: true as const, chave: `vazio-${i}` })),
  ];
  return (
    <FlatList
      {...rest}
      // Uma FlatList não pode mudar numColumns sem remontar.
      key={`grelha-${n}`}
      data={celulas}
      numColumns={n}
      columnWrapperStyle={n > 1 ? { gap } : undefined}
      contentContainerStyle={[{ gap }, contentContainerStyle]}
      keyExtractor={(c, i) => (c.vazia ? c.chave : keyExtractor(c.item, i))}
      renderItem={({ item: c, index }) => (
        <View style={{ flex: 1 }} importantForAccessibility={c.vazia ? 'no-hide-descendants' : 'auto'}>
          {c.vazia ? null : renderItem(c.item, index)}
        </View>
      )}
    />
  );
}
