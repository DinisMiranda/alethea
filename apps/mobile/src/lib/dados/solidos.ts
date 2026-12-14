/**
 * Sólidos dos dados (d4 a d20): vértices, faces, valores e a rotação de simetria.
 * O resultado nunca é decidido aqui: a física só dá o movimento. Depois de simular o lançamento
 * vê-se que face ficou para cima e roda-se a malha por uma simetria do próprio sólido, para essa
 * face passar a ser a do valor do servidor. Como a rotação é uma simetria, a forma visível é
 * idêntica à do corpo físico em todos os fotogramas.
 */
import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import type { TipoDado } from './mao';

const PHI = (1 + Math.sqrt(5)) / 2;
export const RAIO: Record<TipoDado, number> = { d4: 1.15, d6: 1.0, d8: 1.0, d10: 1.0, d12: 1.02, d20: 1.08 };

export type Face = { idx: number[]; n: Vector3; c: Vector3; d: number; x: Vector3; y: Vector3; inraio: number };
export type Solido = {
  tipo: TipoDado; V: Vector3[]; F: Face[];
  /** Valor de cada face (pares opostos somam N+1). No d4 o valor está no vértice: vértice i = valor i+1. */
  valores: number[];
  raioFace: number; inraio: number; colunas: number; linhas: number;
};

function verticesBase(tipo: TipoDado): Vector3[] {
  const v: number[][] = [];
  if (tipo === 'd4') v.push([1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]);
  if (tipo === 'd6') for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
  if (tipo === 'd8') v.push([1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]);
  if (tipo === 'd10') {
    // Trapezoedro pentagonal: a altura do vértice garante que cada "papagaio" é plano.
    const c = 0.105, cos36 = Math.cos(Math.PI / 5), H = (c * (1 + cos36)) / (1 - cos36);
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; v.push([Math.cos(a), k % 2 ? -c : c, Math.sin(a)]); }
    v.push([0, H, 0], [0, -H, 0]);
  }
  if (tipo === 'd12') {
    const a = 1 / PHI;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) v.push([0, s * a, t * PHI], [s * a, t * PHI, 0], [s * PHI, 0, t * a]);
  }
  if (tipo === 'd20') for (const s of [-1, 1]) for (const t of [-1, 1]) v.push([0, s, t * PHI], [s, t * PHI, 0], [s * PHI, 0, t]);
  const r = Math.max(...v.map((p) => Math.hypot(...p)));
  return v.map((p) => new Vector3(p[0], p[1], p[2]).multiplyScalar(RAIO[tipo] / r));
}

/** Faces do invólucro convexo (força bruta: chega para 20 vértices), em sentido anti-horário vistas de fora. */
function faces(V: Vector3[]) {
  const eps = 1e-5, vistas = new Set<string>(), out: { idx: number[]; n: Vector3; c: Vector3; d: number }[] = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    const n = new Vector3().subVectors(V[j], V[i]).cross(new Vector3().subVectors(V[k], V[i]));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    let d = n.dot(V[i]), pos = 0, neg = 0;
    for (const p of V) { const s = n.dot(p) - d; if (s > eps) pos++; else if (s < -eps) neg++; }
    if (pos && neg) continue;
    if (pos) { n.negate(); d = -d; }
    const chave = n.toArray().map((x) => Math.round(x * 1000) + 0).join(); // + 0 evita o -0
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    const idx = V.map((p, m) => [p, m] as const).filter(([p]) => Math.abs(n.dot(p) - d) < eps).map(([, m]) => m);
    const c = idx.reduce((a, m) => a.add(V[m]), new Vector3()).divideScalar(idx.length);
    const e1 = new Vector3().subVectors(V[idx[0]], c).normalize(), e2 = new Vector3().crossVectors(n, e1);
    const ang = (m: number) => { const w = new Vector3().subVectors(V[m], c); return Math.atan2(w.dot(e2), w.dot(e1)); };
    idx.sort((a, b) => ang(a) - ang(b));
    out.push({ idx, n, c, d });
  }
  return out;
}

const cache = new Map<TipoDado, Solido>();

export function solido(tipo: TipoDado): Solido {
  const guardado = cache.get(tipo);
  if (guardado) return guardado;
  const V = verticesBase(tipo), F0 = faces(V);
  const valores = new Array<number>(F0.length).fill(0);
  if (tipo !== 'd4') {
    let proximo = 1;
    F0.forEach((f, i) => {
      if (valores[i]) return;
      const o = F0.findIndex((g) => g.n.dot(f.n) < -0.999);
      valores[i] = proximo; valores[o] = F0.length + 1 - proximo; proximo++;
    });
  }
  // Eixos de cada face para o texto: "cima" aponta para o vértice mais afastado (ou para o meio de uma aresta, nos quadrados).
  const F: Face[] = F0.map((f) => {
    const dist = f.idx.map((m) => V[m].distanceTo(f.c));
    const quadrado = f.idx.length === 4 && Math.max(...dist) - Math.min(...dist) < 1e-4;
    const alvo = quadrado ? V[f.idx[0]].clone().add(V[f.idx[1]]).multiplyScalar(0.5) : V[f.idx[dist.indexOf(Math.max(...dist))]];
    const y = new Vector3().subVectors(alvo, f.c).projectOnPlane(f.n).normalize();
    const x = new Vector3().crossVectors(y, f.n);
    const inraio = Math.min(...f.idx.map((m, k) => {
      const a = V[m], b = V[f.idx[(k + 1) % f.idx.length]];
      const ab = new Vector3().subVectors(b, a), ac = new Vector3().subVectors(f.c, a);
      return ac.clone().sub(ab.clone().multiplyScalar(ac.dot(ab) / ab.lengthSq())).length();
    }));
    return { ...f, x, y, inraio };
  });
  const raioFace = Math.max(...F.flatMap((f) => f.idx.map((m) => V[m].distanceTo(f.c))));
  const colunas = Math.ceil(Math.sqrt(F.length + 1));
  const s: Solido = { tipo, V, F, valores, raioFace, inraio: Math.min(...F.map((f) => f.d)), colunas, linhas: Math.ceil((F.length + 1) / colunas) };
  cache.set(tipo, s);
  return s;
}

/** Face (ou, no d4, vértice) que está para cima com esta orientação, e quão alinhada está com a vertical. */
export function topo(s: Solido, q: Quaternion) {
  const lista = s.tipo === 'd4' ? s.V.map((v) => v.clone().normalize()) : s.F.map((f) => f.n);
  let melhor = 0, max = -2;
  lista.forEach((n, i) => { const y = n.clone().applyQuaternion(q).y; if (y > max) { max = y; melhor = i; } });
  return { i: melhor, alinhamento: max };
}

/** Índice da face (ou vértice, no d4) com esta face de valor. */
export const elementoDoValor = (s: Solido, face: number) => (s.tipo === 'd4' ? face - 1 : s.valores.indexOf(face));
/** Valor que está no elemento i (face, ou vértice no d4). */
export const valorDoElemento = (s: Solido, i: number) => (s.tipo === 'd4' ? i + 1 : s.valores[i]);

/** Rotação do grupo de simetria do sólido que leva o elemento `de` (face ou vértice) ao elemento `para`. */
export function simetria(s: Solido, de: number, para: number): Quaternion {
  const quadro = (n: Vector3, u: Vector3) => {
    const x = u.clone().projectOnPlane(n).normalize();
    return new Matrix4().makeBasis(x, n, new Vector3().crossVectors(x, n));
  };
  let origem: Matrix4, candidatos: Matrix4[];
  if (s.tipo === 'd4') {
    const n = (i: number) => s.V[i].clone().normalize();
    const outro = (i: number) => s.V.findIndex((_, k) => k !== i);
    origem = quadro(n(de), s.V[outro(de)]);
    candidatos = s.V.map((_, k) => k).filter((k) => k !== para).map((k) => quadro(n(para), s.V[k]));
  } else {
    const f = s.F[de], g = s.F[para];
    origem = quadro(f.n, s.V[f.idx[0]].clone().sub(f.c));
    candidatos = g.idx.map((m) => quadro(g.n, s.V[m].clone().sub(g.c)));
  }
  const inv = origem.clone().transpose();
  for (const c of candidatos) {
    const R = c.clone().multiply(inv);
    const ok = s.V.every((p) => { const r = p.clone().applyMatrix4(R); return s.V.some((q) => q.distanceToSquared(r) < 1e-6); });
    if (ok) return new Quaternion().setFromRotationMatrix(R);
  }
  return new Quaternion(); // não acontece: todos estes sólidos são transitivos nas faces
}

/** Malha com arestas chanfradas: faces encolhidas no próprio plano, ligadas por tiras e tampas. UV num atlas por face. */
export function malhaChanfrada(s: Solido): BufferGeometry {
  const { V, F } = s, bisel = 0.075 * RAIO[s.tipo];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const L = 1 / s.colunas, A = 1 / s.linhas;
  type P = { p: Vector3; n: Vector3; uv: number[] };
  const uvCelula = (fi: number, p: Vector3) => {
    const f = F[fi], w = new Vector3().subVectors(p, f.c), k = 0.44 / s.raioFace;
    const col = fi % s.colunas, lin = Math.floor(fi / s.colunas);
    return [(col + 0.5 + w.dot(f.x) * k) * L, 1 - (lin + 0.5 - w.dot(f.y) * k) * A];
  };
  const vazia = F.length; // célula livre do atlas, só com a cor do corpo (para os chanfros)
  const uvVazio = [((vazia % s.colunas) + 0.5) * L, 1 - (Math.floor(vazia / s.colunas) + 0.5) * A];
  const tri = (pts: P[]) => {
    const [a, b, c] = pts;
    const n = new Vector3().subVectors(b.p, a.p).cross(new Vector3().subVectors(c.p, a.p));
    if (n.dot(a.p.clone().add(b.p).add(c.p)) < 0) pts = [a, c, b];
    for (const q of pts) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(q.uv[0], q.uv[1]); }
  };
  const enc = F.map((f) => new Map(f.idx.map((m) => [m, f.c.clone().lerp(V[m], 1 - bisel / f.inraio)])));
  F.forEach((f, fi) => {
    const p = f.idx.map((m) => ({ p: enc[fi].get(m)!, n: f.n, uv: uvCelula(fi, enc[fi].get(m)!) }));
    for (let k = 1; k < p.length - 1; k++) tri([p[0], p[k], p[k + 1]]);
  });
  const arestas = new Map<string, number[]>();
  F.forEach((f, fi) => f.idx.forEach((m, k) => {
    const o = f.idx[(k + 1) % f.idx.length], chave = m < o ? `${m}-${o}` : `${o}-${m}`;
    if (!arestas.has(chave)) arestas.set(chave, []);
    arestas.get(chave)!.push(fi);
  }));
  const pt = (fi: number, m: number): P => ({ p: enc[fi].get(m)!, n: F[fi].n, uv: uvVazio });
  for (const [chave, [f, g]] of arestas) {
    const [a, b] = chave.split('-').map(Number);
    tri([pt(f, a), pt(f, b), pt(g, b)]); tri([pt(f, a), pt(g, b), pt(g, a)]);
  }
  V.forEach((v, m) => {
    const fs = F.map((f, fi) => [f, fi] as const).filter(([f]) => f.idx.includes(m)).map(([, fi]) => fi);
    const eixo = v.clone().normalize(), e1 = enc[fs[0]].get(m)!.clone().sub(v).projectOnPlane(eixo).normalize(), e2 = new Vector3().crossVectors(eixo, e1);
    const ang = (fi: number) => { const w = enc[fi].get(m)!.clone().sub(v); return Math.atan2(w.dot(e2), w.dot(e1)); };
    fs.sort((a, b) => ang(a) - ang(b));
    for (let k = 1; k < fs.length - 1; k++) tri([pt(fs[0], m), pt(fs[k], m), pt(fs[k + 1], m)]);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

/** Gerador pseudo-aleatório com semente (mulberry32): a física é reprodutível. */
export function aleatorio(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
