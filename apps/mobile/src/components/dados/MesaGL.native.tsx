/**
 * Mesa 3D no telemóvel: GLView do expo-gl com o mesmo motor da web. Não há canvas 2D, por isso os
 * números das faces vêm de atlas em PNG (assets/dados). O feltro é a cor de fundo do GL, porque a
 * transparência do GLView não é fiável no Android.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, PixelRatio, View } from 'react-native';
import { Asset } from 'expo-asset';
import { type ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import * as THREE from 'three';
import type { CorDadoNome, Variante } from '@/lib/dados/mao';
import type { Solido } from '@/lib/dados/solidos';
import { criarMotor, type Motor } from './motor';
import type { PropsMesaGL } from './tipos';
import { estado } from '@/lib/estadoAcessivel';

// O Metro precisa de require() estático para incluir os assets.
const ATLAS: Record<string, number> = {
  'escuro|d4|normal': require('../../../assets/dados/escuro-d4-normal.png'),
  'escuro|d6|normal': require('../../../assets/dados/escuro-d6-normal.png'),
  'escuro|d8|normal': require('../../../assets/dados/escuro-d8-normal.png'),
  'escuro|d10|normal': require('../../../assets/dados/escuro-d10-normal.png'),
  'escuro|d10|dezenas': require('../../../assets/dados/escuro-d10-dezenas.png'),
  'escuro|d10|unidades': require('../../../assets/dados/escuro-d10-unidades.png'),
  'escuro|d12|normal': require('../../../assets/dados/escuro-d12-normal.png'),
  'escuro|d20|normal': require('../../../assets/dados/escuro-d20-normal.png'),
  'claro|d4|normal': require('../../../assets/dados/claro-d4-normal.png'),
  'claro|d6|normal': require('../../../assets/dados/claro-d6-normal.png'),
  'claro|d8|normal': require('../../../assets/dados/claro-d8-normal.png'),
  'claro|d10|normal': require('../../../assets/dados/claro-d10-normal.png'),
  'claro|d10|dezenas': require('../../../assets/dados/claro-d10-dezenas.png'),
  'claro|d10|unidades': require('../../../assets/dados/claro-d10-unidades.png'),
  'claro|d12|normal': require('../../../assets/dados/claro-d12-normal.png'),
  'claro|d20|normal': require('../../../assets/dados/claro-d20-normal.png'),
  'fome|d10|normal': require('../../../assets/dados/fome-d10-normal.png'),
};

const chave = (tema: string, tipo: string, variante: Variante, cor: CorDadoNome) =>
  cor === 'fome' ? `fome|${tipo}|normal` : `${tema === 'claro' ? 'claro' : 'escuro'}|${tipo}|${variante}`;

/** Carrega os PNG do tema para texturas que o expo-gl envia diretamente do ficheiro. */
async function carregarAtlas(tema: string) {
  const texturas = new Map<string, THREE.Texture>();
  const usados = Object.keys(ATLAS).filter((k) => k.startsWith('fome|') || k.startsWith(`${tema === 'claro' ? 'claro' : 'escuro'}|`));
  await Promise.all(usados.map(async (k) => {
    const asset = Asset.fromModule(ATLAS[k]);
    await asset.downloadAsync();
    const tex = new THREE.Texture();
    // O expo-gl aceita { localUri } no lugar dos píxeis: o three trata-a como uma DataTexture.
    // O expo-gl só lê ficheiros reais (file://). Os recursos embutidos do Android (file:///android_res/) não servem:
    // sem ficheiro, a mesa passa a 2D em vez de mostrar dados sem números.
    const uri = asset.localUri ?? '';
    if (!uri.startsWith('file://') || uri.startsWith('file:///android_res/') || !asset.width || !asset.height) {
      texturas.forEach((t) => t.dispose());
      throw new Error(`Atlas dos dados sem ficheiro local: ${k}`);
    }
    tex.image = { data: { localUri: uri }, width: asset.width, height: asset.height };
    (tex as unknown as { isDataTexture: boolean }).isDataTexture = true;
    tex.flipY = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    texturas.set(k, tex);
  }));
  return texturas;
}

/** Liga o motor ao componente sem passar pelo ciclo de render (o motor muda fora do React). */
class Ligacao {
  motor: Motor | null = null;
  /** Sobe a cada contexto novo ou desmontagem: um aoCriar antigo que acabe tarde não se liga. */
  geracao = 0;
  private texturas: THREE.Texture[] = [];
  l = 1;
  private a = 1;
  ligar(m: Motor, texturas: THREE.Texture[]) {
    this.largar();
    this.motor = m; this.texturas = texturas;
    m.redimensionar(this.l, this.a);
  }
  medir(l: number, a: number) { this.l = l; this.a = a; this.motor?.redimensionar(l, a); }
  desligar() { this.geracao++; this.largar(); }
  private largar() {
    this.motor?.destruir(); this.motor = null;
    this.texturas.forEach((t) => t.dispose()); this.texturas = [];
  }
}

export function MesaGL(props: PropsMesaGL) {
  const atual = useRef(props);
  useEffect(() => { atual.current = props; });
  // Estado mutável fora do ciclo de render: o motor e o tamanho da mesa.
  const [caixa] = useState(() => new Ligacao());

  useEffect(() => () => {
    if (caixa.motor) atual.current.aoPronto(undefined);
    caixa.desligar();
  }, [caixa, props.tema, props.limite]);

  const gestos = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !!caixa.motor && (caixa.motor.estado === 'mao' || caixa.motor.estado === 'resultado'),
    onMoveShouldSetPanResponder: () => false,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { caixa.motor?.tocar(e.nativeEvent.locationX, e.nativeEvent.locationY); },
    onPanResponderMove: (e) => caixa.motor?.mover(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onPanResponderRelease: (e) => caixa.motor?.soltar(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onPanResponderTerminate: (e) => caixa.motor?.soltar(e.nativeEvent.locationX, e.nativeEvent.locationY),
  }), [caixa]);

  const aoCriar = async (gl: ExpoWebGLRenderingContext) => {
    const { tema, cores, limite, compacto, feltro } = atual.current;
    const geracao = caixa.geracao;
    try {
      const largura = gl.drawingBufferWidth, altura = gl.drawingBufferHeight;
      const canvas = {
        width: largura, height: altura, style: {}, clientWidth: largura, clientHeight: altura,
        addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl,
      } as unknown as HTMLCanvasElement;
      // O contexto já existe: o antialias é o do GLView. O pixel ratio sai do buffer real, para o viewport bater certo.
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext });
      renderer.setPixelRatio(caixa.l > 1 ? largura / caixa.l : PixelRatio.get());
      renderer.setClearColor(feltro, 1);
      const texturas = await carregarAtlas(tema);
      if (geracao !== caixa.geracao) { texturas.forEach((t) => t.dispose()); renderer.dispose(); return; }
      const m = criarMotor({
        renderer, cores, limite, compacto, material: 'padrao',
        textura: (s: Solido, variante: Variante, cor: CorDadoNome) => texturas.get(chave(tema, s.tipo, variante, cor))!,
        reduzirMovimento: () => atual.current.reduzirMovimento(),
        aoAgarrar: () => atual.current.aoAgarrar(),
        aoAssentar: () => atual.current.aoAssentar(),
        aoErro: (e) => atual.current.aoErro(e),
        aoEstado: (e) => atual.current.aoEstado(e),
        aposDesenhar: () => gl.endFrameEXP(),
      });
      caixa.ligar(m, [...texturas.values()]);
      atual.current.aoPronto(m);
    } catch (e) {
      console.warn('Mesa de dados em 2D:', e);
      atual.current.aoPronto(null);
    }
  };

  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      onLayout={(e) => {
        caixa.medir(e.nativeEvent.layout.width, e.nativeEvent.layout.height);
      }}
      accessible
      accessibilityRole="button"
      accessibilityLabel={props.rotulo}
      {...estado({ disabled: props.desativada })}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => caixa.motor?.lancar()}
      {...gestos.panHandlers}>
      {/* A chave refaz o contexto GL quando muda o tema ou o limite de dados. */}
      <GLView key={`${props.tema}|${props.limite}`} style={{ flex: 1 }} onContextCreate={aoCriar} />
    </View>
  );
}
