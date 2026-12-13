import type { ReactElement } from 'react';
import { FlatList, View, type FlatListProps } from 'react-native';
import { spacing } from '@alethea/tokens';
import { useLayout } from '@/lib/useLayout';

type Props<T> = Omit<FlatListProps<T>, 'numColumns' | 'renderItem'> & {
  /** Colunas por classe de largura, ex.: { compacto: 1, medio: 2, largo: 3 }. */
  colunas: { compacto: number; medio?: number; largo?: number };
  renderItem: (item: T, index: number) => ReactElement | null;
  gap?: number;
};

/** Lista em grelha que muda de colunas com a largura (telemóvel, iPad, PC). */
export function Grelha<T>({ colunas, renderItem, gap = spacing.s, ...rest }: Props<T>) {
  const { escolher } = useLayout();
  const n = escolher(colunas);
  return (
    <FlatList
      // Uma FlatList não pode mudar numColumns sem remontar.
      key={`grelha-${n}`}
      numColumns={n}
      columnWrapperStyle={n > 1 ? { gap } : undefined}
      contentContainerStyle={{ gap }}
      renderItem={({ item, index }) => <View style={{ flex: 1 / n }}>{renderItem(item, index)}</View>}
      {...rest}
    />
  );
}
