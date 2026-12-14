/**
 * Pré-simulação do lançamento com cannon-es: corre inteiro de uma vez (passo fixo de 1/60) e grava
 * posição e rotação de cada dado por fotograma. A animação só reproduz estes fotogramas.
 */
import { Body, ContactMaterial, ConvexPolyhedron, Material, Plane, Vec3, World } from 'cannon-es';
import { Quaternion, type Vector3 } from 'three';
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
  /** Algum dado ficou encostado (sem uma face bem virada para cima): repetir com outra semente. */
  encostado: boolean;
};

export function simular(dados: Inicio[], limites: { x: number; z: number }, tentativa: number): Simulacao {
  const world = new World({ gravity: new Vec3(0, -G, 0), allowSleep: true });
  (world.solver as unknown as { iterations: number }).iterations = 14;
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

  const max = FPS * 6, fot = corpos.map(() => new Float32Array(max * 7));
  let n = 0;
  for (; n < max; n++) {
    world.step(1 / FPS);
    corpos.forEach((b, i) => fot[i].set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], n * 7));
    if (corpos.every((b) => b.sleepState === Body.SLEEPING)) { n++; break; }
  }
  const finais = corpos.map((b) => new Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
  // No d4 o vértice de cima nunca fica na vertical (cos ≈ 0,33): só se exige que esteja pousado numa face.
  const encostado = dados.some((d, i) => topo(solido(d.tipo), finais[i]).alinhamento < (d.tipo === 'd4' ? 0.94 : 0.985));
  return { fot, n, finais, encostado };
}

/** Repete com outra semente se um dado ficar encostado (até 6 vezes); fica a última tentativa. */
export function simularAteAssentar(dados: Inicio[], limites: { x: number; z: number }) {
  let sim = simular(dados, limites, 0);
  for (let t = 1; t < 6 && sim.encostado; t++) sim = simular(dados, limites, t);
  return sim;
}
