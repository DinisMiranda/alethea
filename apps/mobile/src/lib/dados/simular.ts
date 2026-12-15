/**
 * Pré-simulação do lançamento com cannon-es (passo fixo de 1/60): grava posição e rotação de cada dado
 * por fotograma, e a animação só reproduz estes fotogramas. Corre aos bocados (`simularPorPartes`),
 * para o ecrã não congelar no telemóvel, onde o JavaScript é bem mais lento.
 */
import { Body, ContactMaterial, ConvexPolyhedron, Material, Plane, Vec3, World } from 'cannon-es';
import { Quaternion, Vector3 } from 'three';
import type { TipoDado } from './mao';
import { aleatorio, solido, topo } from './solidos';

export const FPS = 60;
const G = 48; // gravidade em unidades da mesa (um dado tem ~2 unidades); dá um lançamento de ~1,5 s

export type Inicio = { tipo: TipoDado; p: Vector3; q: Quaternion; v: { x: number; y: number; z: number } };
export type Simulacao = {
  /** Por dado: n fotogramas de 7 números (x, y, z, qx, qy, qz, qw). */
  fot: Float32Array[];
  n: number;
  finais: Quaternion[];
  /** Algum dado ficou bem de pé, encostado (o acabamento seria um salto visível): repetir com outra semente. */
  encostado: boolean;
};

/** Fotogramas do acabamento: o dado que ficou um pouco inclinado roda até assentar na face de cima (~0,2 s). */
const ACABAMENTO = 14;
/** Abaixo disto o acabamento já se nota demasiado: vale mais repetir o lançamento. */
const INCLINADO_DEMAIS = 0.86;

export type OpcoesSim = {
  /** Iterações do solver: menos é mais rápido e um pouco menos estável nos empilhamentos. */
  iteracoes?: number;
};

/** Prepara uma simulação que avança por passos: `avancar(ms)` corre até gastar esse tempo e devolve o fim, quando chega. */
export function criarSimulacao(dados: Inicio[], limites: { x: number; z: number }, tentativa: number, op: OpcoesSim = {}) {
  const world = new World({ gravity: new Vec3(0, -G, 0), allowSleep: true });
  (world.solver as unknown as { iterations: number }).iterations = op.iteracoes ?? 14;
  const mDado = new Material('dado'), mChao = new Material('chao'), mParede = new Material('parede');
  world.addContactMaterial(new ContactMaterial(mDado, mChao, { friction: 0.32, restitution: 0.32 }));
  world.addContactMaterial(new ContactMaterial(mDado, mParede, { friction: 0.08, restitution: 0.55 }));
  world.addContactMaterial(new ContactMaterial(mDado, mDado, { friction: 0.2, restitution: 0.4 }));
  const plano = (pos: [number, number, number], eixo: [number, number, number], ang: number, mat: Material) => {
    const b = new Body({ mass: 0, material: mat, shape: new Plane() });
    b.position.set(...pos);
    b.quaternion.setFromAxisAngle(new Vec3(...eixo), ang);
    world.addBody(b);
  };
  const { x, z } = limites;
  plano([0, 0, 0], [1, 0, 0], -Math.PI / 2, mChao);
  plano([0, 14, 0], [1, 0, 0], Math.PI / 2, mParede);
  plano([-x, 0, 0], [0, 1, 0], Math.PI / 2, mParede);
  plano([x, 0, 0], [0, 1, 0], -Math.PI / 2, mParede);
  plano([0, 0, -z], [0, 1, 0], 0, mParede);
  plano([0, 0, z], [0, 1, 0], Math.PI, mParede);

  const rnd = aleatorio(tentativa * 7919 + 17);
  const corpos = dados.map((d) => {
    const s = solido(d.tipo);
    const b = new Body({
      mass: 1, material: mDado, linearDamping: 0.08, angularDamping: 0.12, allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.35,
      shape: new ConvexPolyhedron({ vertices: s.V.map((v) => new Vec3(v.x, v.y, v.z)), faces: s.F.map((f) => [...f.idx]) }),
    });
    b.position.set(d.p.x, d.p.y, d.p.z);
    b.quaternion.set(d.q.x, d.q.y, d.q.z, d.q.w);
    b.velocity.set(d.v.x * (0.9 + rnd() * 0.2) + (rnd() - 0.5) * 3, d.v.y, d.v.z * (0.9 + rnd() * 0.2) + (rnd() - 0.5) * 3);
    b.angularVelocity.set((rnd() - 0.5) * 40, (rnd() - 0.5) * 24, (rnd() - 0.5) * 40);
    world.addBody(b);
    return b;
  });

  const max = FPS * 5, fot = corpos.map(() => new Float32Array((max + ACABAMENTO) * 7));
  let n = 0, fim: Simulacao | null = null;
  /**
   * A física acabou (todos parados, ou ao fim de 5 s). Os dados um pouco inclinados (contra a parede ou
   * outro dado) rodam até a face de cima, ou o vértice no d4, ficar na vertical e descem até ao chão.
   */
  const acabar = (): Simulacao => {
    const fisica = corpos.map((b) => new Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
    const alinh = dados.map((d, i) => topo(solido(d.tipo), fisica[i]));
    const finais = fisica.map((q, i) => {
      const sol = solido(dados[i].tipo), t = alinh[i];
      if (t.alinhamento > 0.9995) return q;
      const dir = (sol.tipo === 'd4' ? sol.V[t.i].clone().normalize() : sol.F[t.i].n.clone()).applyQuaternion(q);
      return new Quaternion().setFromUnitVectors(dir, new Vector3(0, 1, 0)).multiply(q);
    });
    const precisa = alinh.some((t) => t.alinhamento <= 0.9995);
    if (precisa) {
      const de = corpos.map((b) => [b.position.x, b.position.y, b.position.z] as const);
      // Altura de repouso: o vértice mais baixo do sólido, já rodado, fica no chão.
      const alturas = finais.map((q, i) => -Math.min(...solido(dados[i].tipo).V.map((v) => v.clone().applyQuaternion(q).y)));
      const qi = new Quaternion();
      for (let k = 1; k <= ACABAMENTO; k++) {
        const e = 1 - Math.pow(1 - k / ACABAMENTO, 3);
        corpos.forEach((_, i) => {
          if (alinh[i].alinhamento > 0.9995) { fot[i].copyWithin(n * 7, (n - 1) * 7, n * 7); return; }
          qi.slerpQuaternions(fisica[i], finais[i], e);
          fot[i].set([de[i][0], de[i][1] + (alturas[i] - de[i][1]) * e, de[i][2], qi.x, qi.y, qi.z, qi.w], n * 7);
        });
        n++;
      }
    }
    const encostado = alinh.some((t) => t.alinhamento < INCLINADO_DEMAIS);
    return { fot, n, finais, encostado };
  };
  return {
    avancar(ms = Infinity): Simulacao | null {
      if (fim) return fim;
      const t0 = Date.now();
      while (n < max) {
        world.step(1 / FPS);
        corpos.forEach((b, i) => fot[i].set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], n * 7));
        n++;
        if (corpos.every((b) => b.sleepState === Body.SLEEPING)) break;
        if (Date.now() - t0 >= ms) return null;
      }
      fim = acabar();
      return fim;
    },
  };
}

export function simular(dados: Inicio[], limites: { x: number; z: number }, tentativa: number, op?: OpcoesSim): Simulacao {
  return criarSimulacao(dados, limites, tentativa, op).avancar()!;
}

/** Só se repete quando um dado ficou de pé; o resto resolve-se com o acabamento. */
const TENTATIVAS = 3;

/** Repete com outra semente se um dado ficar de pé (até 3 vezes); fica a última tentativa. */
export function simularAteAssentar(dados: Inicio[], limites: { x: number; z: number }, op?: OpcoesSim) {
  let sim = simular(dados, limites, 0, op);
  for (let t = 1; t < TENTATIVAS && sim.encostado; t++) sim = simular(dados, limites, t, op);
  return sim;
}

/**
 * O mesmo que `simularAteAssentar`, mas aos bocados de `fatia` ms, devolvendo o controlo ao ecrã entre eles
 * (os dados continuam a abanar na mão e os toques respondem). `cancelado()` pára a meio.
 */
export async function simularPorPartes(
  dados: Inicio[], limites: { x: number; z: number },
  op: OpcoesSim & { fatia?: number; cancelado?: () => boolean } = {},
): Promise<Simulacao | null> {
  const pausa = () => new Promise<void>((r) => setTimeout(r, 0));
  let sim: Simulacao | null = null;
  for (let t = 0; t < TENTATIVAS && (!sim || sim.encostado); t++) {
    const s = criarSimulacao(dados, limites, t, op);
    let fim = s.avancar(op.fatia ?? 8);
    while (!fim) {
      await pausa();
      if (op.cancelado?.()) return null;
      fim = s.avancar(op.fatia ?? 8);
    }
    sim = fim;
  }
  return sim;
}
