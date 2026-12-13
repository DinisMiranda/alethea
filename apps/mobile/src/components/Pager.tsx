import { useRef, useState, type ReactNode } from 'react';
import { FlatList, Platform, Pressable, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { IconButton, Text } from './ui';

type Pagina = { chave: string; titulo: string; conteudo: ReactNode };

/**
 * Painel com páginas que deslizam na horizontal (Perícias · Rituais · Armas na Ficha).
 * Os títulos no topo também mudam de página; na web há setas, porque com o rato não se desliza.
 */
export function Pager({ paginas, inicial = 0, onMudar }: { paginas: Pagina[]; inicial?: number; onMudar?: (i: number) => void }) {
  const { colors } = useTheme();
  const lista = useRef<FlatList<Pagina>>(null);
  const [largura, setLargura] = useState(0);
  const [atual, setAtual] = useState(inicial);

  const ir = (i: number) => {
    const alvo = Math.max(0, Math.min(paginas.length - 1, i));
    lista.current?.scrollToIndex({ index: alvo, animated: true });
    setAtual(alvo);
    onMudar?.(alvo);
  };
  const aoParar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!largura) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / largura);
    setAtual(i);
    onMudar?.(i);
  };

  return (
    <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.s }}>
        {Platform.OS === 'web' ? <IconButton Icon={ChevronLeft} label="Página anterior" onPress={() => ir(atual - 1)} /> : null}
        {paginas.map((p, i) => {
          const ativa = i === atual;
          return (
            <Pressable key={p.chave} accessibilityRole="tab" accessibilityState={{ selected: ativa }} onPress={() => ir(i)}
              style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: ativa ? colors.borda.marca : 'transparent' }}>
              <Text variant="corpo/m" tone={ativa ? 'marca' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }}>{p.titulo}</Text>
            </Pressable>
          );
        })}
        {Platform.OS === 'web' ? <IconButton Icon={ChevronRight} label="Página seguinte" onPress={() => ir(atual + 1)} /> : null}
      </View>
      {largura > 0 ? (
        <FlatList
          ref={lista}
          data={paginas}
          horizontal
          pagingEnabled
          initialScrollIndex={inicial}
          keyExtractor={(p) => p.chave}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, i) => ({ length: largura, offset: largura * i, index: i })}
          onMomentumScrollEnd={aoParar}
          renderItem={({ item }) => <View style={{ width: largura, flex: 1 }}>{item.conteudo}</View>}
        />
      ) : null}
    </View>
  );
}
