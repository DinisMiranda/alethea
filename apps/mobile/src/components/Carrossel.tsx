import { useEffect, useRef, useState, type ReactElement } from 'react';
import { FlatList, Platform, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle } from 'react-native';
import { indiceAtivo, indiceDe } from '@/lib/rolagem';
import { BordasDesvanecidas } from './BordasDesvanecidas';

/** O que cada cartão recebe: se está ao centro, e como pedir para ir para o centro (toque num vizinho). */
export type EstadoCartao = { ativo: boolean; centrar: () => void };

type Props<T> = {
  dados: T[];
  largura: number;
  /** Espaço entre cartões. */
  espaco: number;
  render: (item: T, estado: EstadoCartao) => ReactElement;
  chave: (item: T) => string;
  label: string;
  /** Cartão ao centro, quando o carrossel anda junto com outro (as campanhas e as notas da Home). */
  indice?: number;
  aoMudar?: (i: number) => void;
};

const web = Platform.OS === 'web';

type Alvo = { i: number; ate: number };
/** Fora do componente: só se chama em toques e efeitos, nunca a desenhar. */
const novoAlvo = (i: number): Alvo => ({ i, ate: Date.now() + 700 });
// No browser, o snap faz-se por CSS (o react-native-web não suporta snapToInterval).
const snapWeb = (web ? { scrollSnapType: 'x mandatory' } : {}) as ViewStyle;
const itemWeb = (web ? { scrollSnapAlign: 'center' } : {}) as ViewStyle;

/**
 * Cartões na horizontal com snap: o ativo ao centro e os vizinhos a espreitar dos dois lados, desvanecidos.
 * Tocar num vizinho trá-lo para o centro (é assim que se anda com o rato, no PC).
 */
export function Carrossel<T>({ dados, largura, espaco, render, chave, label, indice, aoMudar }: Props<T>) {
  const lista = useRef<FlatList<T>>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [proprio, setProprio] = useState(0);
  const [contentor, setContentor] = useState(0);
  // A lista pode ter encolhido (saiu-se de uma campanha): o ativo fica sempre dentro dela.
  const atual = indiceAtivo(indice ?? proprio, dados.length);
  const passo = largura + espaco;
  const margem = Math.max(0, (contentor - largura) / 2);
  /** Onde a lista está, e com que passo (para não voltar a rolar para onde já está). */
  const posicao = useRef({ i: 0, passo: 0 });
  /**
   * Rolagem pedida por código: as paragens a meio dela (no nativo) não contam como escolha.
   * Tem prazo: se a lista já lá estava e não rolou, o próximo swipe conta na mesma.
   */
  const alvo = useRef<Alvo | null>(null);

  const mudar = (i: number) => {
    setProprio(i);
    if (i !== atual) aoMudar?.(i);
  };
  const rolar = (i: number, animado: boolean) => {
    posicao.current = { i, passo };
    if (animado) alvo.current = novoAlvo(i);
    lista.current?.scrollToOffset({ offset: i * passo, animated: animado });
  };
  const ir = (i: number) => {
    const destino = indiceDe(i * passo, passo, dados.length);
    rolar(destino, true);
    mudar(destino);
  };
  const aoParar = (x: number) => {
    const i = indiceDe(x, passo, dados.length);
    if (alvo.current) {
      if (i !== alvo.current.i && Date.now() < alvo.current.ate) return;
      alvo.current = null;
    }
    posicao.current = { i, passo };
    mudar(i);
  };
  const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!web) return;
    const x = e.nativeEvent.contentOffset.x;
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => aoParar(x), 120);
  };
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  // O outro carrossel mudou (este acompanha), ou mudou a largura dos cartões (rodar o ecrã: volta a centrar).
  useEffect(() => {
    if (!contentor || !dados.length) return;
    const p = posicao.current;
    const animado = !(p.passo && p.passo !== passo);
    if (animado && atual === p.i) { posicao.current = { i: atual, passo }; return; }
    posicao.current = { i: atual, passo };
    if (animado) alvo.current = novoAlvo(atual);
    lista.current?.scrollToOffset({ offset: atual * passo, animated: animado });
  }, [atual, passo, contentor, dados.length]);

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
        contentContainerStyle={{ gap: espaco, paddingHorizontal: margem }}
        getItemLayout={(_, i) => ({ length: passo, offset: passo * i, index: i })}
        onMomentumScrollEnd={(e) => aoParar(e.nativeEvent.contentOffset.x)}
        onScroll={aoRolar}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => <View style={itemWeb}>{render(item, { ativo: index === atual, centrar: () => ir(index) })}</View>}
      />
      <BordasDesvanecidas largura={Math.min(margem * 0.75, 110)} />
    </View>
  );
}
