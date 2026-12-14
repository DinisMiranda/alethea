/**
 * Mesa 3D na web: um canvas WebGL transparente por cima do feltro, com rato, dedo e teclado.
 * (No telemóvel é o MesaGL.native.tsx, com o expo-gl.)
 */
import { useEffect, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fonts } from '@alethea/tokens';
import { desenharAtlas } from './atlas';
import { criarMotor, type Motor } from './motor';
import type { PropsMesaGL } from './tipos';

const temWebGL2 = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};

export function MesaGL(props: PropsMesaGL) {
  const host = useRef<ViewInstance>(null);
  // As funções do ecrã mudam a cada render; o motor lê sempre as mais recentes.
  const atual = useRef(props);
  useEffect(() => { atual.current = props; });
  const { tema, limite, compacto, cores, rotulo, desativada } = props;
  const tela = useRef<HTMLCanvasElement | null>(null);

  // O rótulo e o estado acompanham a mão (o canvas é criado uma vez por motor).
  useEffect(() => {
    tela.current?.setAttribute('aria-label', rotulo);
    tela.current?.setAttribute('aria-disabled', String(desativada));
  }, [rotulo, desativada]);

  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    if (!temWebGL2()) { atual.current.aoPronto(null); return; }
    let motor: Motor | null = null, ro: ResizeObserver | null = null, cancelado = false, renderer: THREE.WebGLRenderer | null = null;
    const canvas = document.createElement('canvas');
    tela.current = canvas;
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', cursor: 'grab', touchAction: 'none', outline: 'none' });
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'button');
    canvas.setAttribute('aria-label', atual.current.rotulo);

    (async () => {
      try {
        await document.fonts.load(`64px ${fonts.goticaSemiBold}`);
        if (cancelado) return;
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        const pmrem = new THREE.PMREMGenerator(renderer);
        const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        const r = renderer;
        motor = criarMotor({
          renderer: r, cores, limite, compacto, ambiente, material: compacto ? 'padrao' : 'fisico',
          textura: (s, variante, cor) => {
            const C = compacto ? 128 : 256, cv = document.createElement('canvas');
            cv.width = s.colunas * C; cv.height = s.linhas * C;
            desenharAtlas(cv.getContext('2d')!, s, variante, cores.dado[cor], C);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = r.capabilities.getMaxAnisotropy();
            return tex;
          },
          reduzirMovimento: () => atual.current.reduzirMovimento(),
          aoAgarrar: () => atual.current.aoAgarrar(),
          aoAssentar: () => atual.current.aoAssentar(),
          aoErro: (e) => atual.current.aoErro(e),
          aoEstado: (e) => {
            canvas.style.cursor = e === 'agarrado' ? 'grabbing' : 'grab';
            atual.current.aoEstado(e);
          },
        });
        el.appendChild(canvas);
        const m = motor;
        const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
        let dedo: number | null = null;
        canvas.addEventListener('pointerdown', (e) => {
          if (dedo !== null || !m.tocar(...local(e))) return;
          dedo = e.pointerId;
          canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) m.mover(...local(e)); });
        const soltar = (e: PointerEvent) => { if (e.pointerId !== dedo) return; dedo = null; m.soltar(...local(e)); };
        canvas.addEventListener('pointerup', soltar);
        canvas.addEventListener('pointercancel', soltar);
        canvas.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.lancar(); }
        });
        ro = new ResizeObserver(() => m.redimensionar(el.clientWidth, el.clientHeight));
        ro.observe(el);
        m.redimensionar(el.clientWidth, el.clientHeight);
        atual.current.aoPronto(m);
      } catch (e) {
        console.warn('Mesa de dados em 2D:', e);
        if (!cancelado) atual.current.aoPronto(null);
      }
    })();

    return () => {
      cancelado = true;
      ro?.disconnect();
      if (motor) atual.current.aoPronto(undefined);
      motor?.destruir();
      // Sem isto o contexto WebGL só morre com o GC e, ao mudar de tema várias vezes, o browser esgota os contextos.
      renderer?.forceContextLoss();
      canvas.remove();
      tela.current = null;
    };
    // O motor refaz-se quando muda o tema ou o tamanho de ecrã (cores, limite e qualidade).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tema, limite, compacto]);

  return <View ref={host} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />;
}
