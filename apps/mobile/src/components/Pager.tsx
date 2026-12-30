import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FlatList, Platform, Pressable, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { indiceDe } from '@/lib/rolagem';
import { useTheme } from '@/theme';
import { IconButton, Text } from './ui';
import { estado } from '@/lib/estadoAcessivel';

type Pagina = { chave: string; titulo: string; conteudo: ReactNode };
const web = Platform.OS === 'web';

/**
 * Painel com páginas que deslizam na horizontal (Perícias · Rituais · Armas na Ficha).
 * Os títulos no topo também mudam de página; na web há setas, porque com o rato não se desliza.
 */
export function Pager({ paginas, inicial = 0, onMudar }: { paginas: Pagina[]; inicial?: number; onMudar?: (i: number) => void }) {
  const { colors } = useTheme();
  const lista = useRef<FlatList<Pagina>>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [largura, setLargura] = useState(0);
  const [atual, setAtual] = useState(inicial);

  const mudar = (i: number) => {
    setAtual(i);
    onMudar?.(i);
  };
  const ir = (i: number) => {
    const alvo = indiceDe(i * largura, largura, paginas.length);
    lista.current?.scrollToOffset({ offset: alvo * largura, animated: true });
    mudar(alvo);
  };
  const aoParar = (x: number) => mudar(indiceDe(x, largura, paginas.length));
  // Na web, onMomentumScrollEnd não dispara: segue-se o onScroll e decide-se quando pára.
  const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!web) return;
    const x = e.nativeEvent.contentOffset.x;
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => aoParar(x), 100);
  };

  // Rodar o iPad, Split View ou redimensionar o browser: volta a alinhar a página atual.
  useEffect(() => {
    if (largura) lista.current?.scrollToOffset({ offset: atual * largura, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [largura]);
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  return (
    <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.s }}>
        {web ? <IconButton Icon={ChevronLeft} label="Página anterior" onPress={() => ir(atual - 1)} /> : null}
        <View accessibilityRole="tablist" style={{ flex: 1, flexDirection: 'row' }}>
          {paginas.map((p, i) => {
            const ativa = i === atual;
            return (
              <Pressable key={p.chave} accessibilityRole="tab" {...estado({ selected: ativa })} onPress={() => ir(i)}
                style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: ativa ? colors.borda.marca : 'transparent' }}>
                <Text variant="corpo/m" tone={ativa ? 'marca' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }}>{p.titulo}</Text>
              </Pressable>
            );
          })}
        </View>
        {web ? <IconButton Icon={ChevronRight} label="Página seguinte" onPress={() => ir(atual + 1)} /> : null}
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
          onMomentumScrollEnd={(e) => aoParar(e.nativeEvent.contentOffset.x)}
          onScroll={aoRolar}
          scrollEventThrottle={16}
          renderItem={({ item }) => <View style={{ width: largura, flex: 1 }}>{item.conteudo}</View>}
        />
      ) : null}
    </View>
  );
}
