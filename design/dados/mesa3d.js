// Mesa de dados 3D do protótipo (three.js + cannon-es).
// O resultado NUNCA é decidido aqui: a física só dá o movimento. Antes de mostrar o lançamento,
// a simulação corre inteira (pré-simulação), vê-se que face ficou para cima em cada dado e roda-se a
// malha por uma simetria do próprio sólido para que essa face passe a ser a do valor do servidor.
// Como a rotação é uma simetria, a forma visível é idêntica à do corpo físico em todos os fotogramas.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PHI = (1 + Math.sqrt(5)) / 2;
const RAIO = { d4: 1.15, d6: 1.0, d8: 1.0, d10: 1.0, d12: 1.02, d20: 1.08 };
const G = 48; // gravidade em unidades da mesa (1 unidade ≈ 8 mm); dá um lançamento de ~1,5 s
const FPS = 60;
const ALTURA_MAO = 3.2;
const CAMARA = { fov: 30, altura: 16 };

// ---------- Geometria dos sólidos ----------
function verticesBase(tipo) {
  const v = [];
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
  return v.map((p) => new THREE.Vector3(...p).multiplyScalar(RAIO[tipo] / r));
}

/** Faces do invólucro convexo (força bruta: chega para 20 vértices). Vértices de cada face em sentido anti-horário visto de fora. */
function faces(V) {
  const eps = 1e-5, vistas = new Set(), out = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    const n = new THREE.Vector3().subVectors(V[j], V[i]).cross(new THREE.Vector3().subVectors(V[k], V[i]));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    let d = n.dot(V[i]), pos = 0, neg = 0;
    for (const p of V) { const s = n.dot(p) - d; if (s > eps) pos++; else if (s < -eps) neg++; }
    if (pos && neg) continue;
    if (pos) { n.negate(); d = -d; }
    const chave = n.toArray().map((x) => Math.round(x * 1000) + 0).join(); // + 0 evita o -0
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    const idx = V.map((p, m) => [p, m]).filter(([p]) => Math.abs(n.dot(p) - d) < eps).map(([, m]) => m);
    const c = idx.reduce((a, m) => a.add(V[m]), new THREE.Vector3()).divideScalar(idx.length);
    const e1 = new THREE.Vector3().subVectors(V[idx[0]], c).normalize(), e2 = new THREE.Vector3().crossVectors(n, e1);
    const ang = (m) => { const w = new THREE.Vector3().subVectors(V[m], c); return Math.atan2(w.dot(e2), w.dot(e1)); };
    idx.sort((a, b) => ang(a) - ang(b));
    out.push({ idx, n, c, d });
  }
  return out;
}

const cacheGeo = new Map();
/** Sólido com faces, valores (pares opostos somam N+1; no d4 os valores estão nos vértices) e a malha chanfrada. */
function solido(tipo) {
  if (cacheGeo.has(tipo)) return cacheGeo.get(tipo);
  const V = verticesBase(tipo), F = faces(V);
  const valores = new Array(F.length).fill(0);
  if (tipo !== 'd4') {
    let proximo = 1;
    F.forEach((f, i) => {
      if (valores[i]) return;
      const o = F.findIndex((g) => g.n.dot(f.n) < -0.999);
      valores[i] = proximo; valores[o] = F.length + 1 - proximo; proximo++;
    });
  }
  // Eixos de cada face para o texto: "cima" aponta para o vértice mais afastado (ou para o meio de uma aresta, nos quadrados).
  for (const f of F) {
    const dist = f.idx.map((m) => V[m].distanceTo(f.c));
    const quadrado = f.idx.length === 4 && Math.max(...dist) - Math.min(...dist) < 1e-4;
    const alvo = quadrado ? V[f.idx[0]].clone().add(V[f.idx[1]]).multiplyScalar(0.5) : V[f.idx[dist.indexOf(Math.max(...dist))]];
    f.y = new THREE.Vector3().subVectors(alvo, f.c).projectOnPlane(f.n).normalize();
    f.x = new THREE.Vector3().crossVectors(f.y, f.n);
    f.inraio = Math.min(...f.idx.map((m, k) => {
      const a = V[m], b = V[f.idx[(k + 1) % f.idx.length]];
      const ab = new THREE.Vector3().subVectors(b, a), ac = new THREE.Vector3().subVectors(f.c, a);
      return ac.clone().sub(ab.clone().multiplyScalar(ac.dot(ab) / ab.lengthSq())).length();
    }));
  }
  const raioFace = Math.max(...F.flatMap((f) => f.idx.map((m) => V[m].distanceTo(f.c))));
  const inraio = Math.min(...F.map((f) => f.d));
  const s = { tipo, V, F, valores, raioFace, inraio, colunas: Math.ceil(Math.sqrt(F.length + 1)) };
  s.linhas = Math.ceil((F.length + 1) / s.colunas);
  s.geometria = malhaChanfrada(s);
  cacheGeo.set(tipo, s);
  return s;
}

/** Malha com arestas chanfradas: faces encolhidas no próprio plano, ligadas por tiras e tampas com normais suaves. */
function malhaChanfrada(s) {
  const { V, F } = s, bisel = 0.075 * RAIO[s.tipo];
  const pos = [], nor = [], uv = [];
  const L = 1 / s.colunas, A = 1 / s.linhas;
  const uvCelula = (fi, p) => {
    const f = F[fi], w = new THREE.Vector3().subVectors(p, f.c), k = 0.44 / s.raioFace;
    const col = fi % s.colunas, lin = Math.floor(fi / s.colunas);
    return [(col + 0.5 + w.dot(f.x) * k) * L, 1 - (lin + 0.5 - w.dot(f.y) * k) * A];
  };
  const vazia = F.length; // célula livre do atlas, só com a cor do corpo (para os chanfros)
  const uvVazio = [((vazia % s.colunas) + 0.5) * L, 1 - (Math.floor(vazia / s.colunas) + 0.5) * A];
  const tri = (pts) => {
    const [a, b, c] = pts;
    const n = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
    if (n.dot(a.p.clone().add(b.p).add(c.p)) < 0) pts = [a, c, b];
    for (const q of pts) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(...q.uv); }
  };
  const enc = F.map((f) => {
    const t = bisel / f.inraio;
    return new Map(f.idx.map((m) => [m, f.c.clone().lerp(V[m], 1 - t)]));
  });
  F.forEach((f, fi) => {
    const p = f.idx.map((m) => ({ p: enc[fi].get(m), n: f.n, uv: uvCelula(fi, enc[fi].get(m)) }));
    for (let k = 1; k < p.length - 1; k++) tri([p[0], p[k], p[k + 1]]);
  });
  const arestas = new Map();
  F.forEach((f, fi) => f.idx.forEach((m, k) => {
    const o = f.idx[(k + 1) % f.idx.length], chave = m < o ? `${m}-${o}` : `${o}-${m}`;
    (arestas.get(chave) ?? arestas.set(chave, []).get(chave)).push(fi);
  }));
  const pt = (fi, m) => ({ p: enc[fi].get(m), n: F[fi].n, uv: uvVazio });
  for (const [chave, [f, g]] of arestas) {
    const [a, b] = chave.split('-').map(Number);
    tri([pt(f, a), pt(f, b), pt(g, b)]); tri([pt(f, a), pt(g, b), pt(g, a)]);
  }
  V.forEach((v, m) => {
    const fs = F.map((f, fi) => [f, fi]).filter(([f]) => f.idx.includes(m)).map(([, fi]) => fi);
    const eixo = v.clone().normalize(), e1 = enc[fs[0]].get(m).clone().sub(v).projectOnPlane(eixo).normalize(), e2 = new THREE.Vector3().crossVectors(eixo, e1);
    const ang = (fi) => { const w = enc[fi].get(m).clone().sub(v); return Math.atan2(w.dot(e2), w.dot(e1)); };
    fs.sort((a, b) => ang(a) - ang(b));
    for (let k = 1; k < fs.length - 1; k++) tri([pt(fs[0], m), pt(fs[k], m), pt(fs[k + 1], m)]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---------- Faces, valores e a rotação de simetria ----------
/** Texto de cada valor: o d10 normal vai de 1 a 10; no d100, as dezenas mostram 00–90 e as unidades 0–9. */
function rotulo(variante, v) {
  if (variante === 'dezenas') return `${v % 10}0`;
  if (variante === 'unidades') return `${v % 10}`;
  return `${v}`;
}
/** Valor do servidor → valor da face do sólido (no d100 o 0 é a face "10"). */
export function valorDaFace(variante, valor) {
  if (variante === 'dezenas') return Math.floor((valor % 100) / 10) || 10;
  if (variante === 'unidades') return valor % 10 || 10;
  return valor;
}

/** Face (ou, no d4, vértice) que está para cima com esta orientação. */
function topo(s, q) {
  const cima = new THREE.Vector3(0, 1, 0);
  const lista = s.tipo === 'd4' ? s.V.map((v) => v.clone().normalize()) : s.F.map((f) => f.n);
  let melhor = 0, max = -2;
  lista.forEach((n, i) => { const y = n.clone().applyQuaternion(q).dot(cima); if (y > max) { max = y; melhor = i; } });
  return { i: melhor, alinhamento: max };
}

/** Rotação do grupo de simetria do sólido que leva o elemento "de" (face ou vértice) ao elemento "para". */
function simetria(s, de, para) {
  const quadro = (n, u) => {
    const x = u.clone().projectOnPlane(n).normalize();
    return new THREE.Matrix4().makeBasis(x, n, new THREE.Vector3().crossVectors(x, n));
  };
  let origem, candidatos;
  if (s.tipo === 'd4') {
    const n = (i) => s.V[i].clone().normalize();
    const outro = (i) => s.V.findIndex((_, k) => k !== i);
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
    if (ok) return new THREE.Quaternion().setFromRotationMatrix(R);
  }
  return new THREE.Quaternion(); // não devia acontecer: todos os sólidos usados são transitivos nas faces
}

/** Índice da face (ou vértice, no d4) que tem o valor pedido. */
function elementoDoValor(s, v) { return s.tipo === 'd4' ? v - 1 : s.valores.indexOf(v); }

// ---------- Texturas (atlas por tipo, variante e cor) ----------
const cacheMat = new Map();
function atlas(s, variante, cor, cores, renderer) {
  const chave = `${s.tipo}|${variante}|${cor}`;
  if (cacheMat.has(chave)) return cacheMat.get(chave);
  const C = 256, cv = document.createElement('canvas');
  cv.width = s.colunas * C; cv.height = s.linhas * C;
  const ctx = cv.getContext('2d');
  const paleta = cores.dado[cor];
  ctx.fillStyle = paleta.corpo; ctx.fillRect(0, 0, cv.width, cv.height);
  const k = (0.44 * C) / s.raioFace;
  const tamanho = { d4: 0.2, d6: 0.5, d8: 0.5, d10: 0.36, d12: 0.4, d20: 0.36 }[s.tipo] * C;
  s.F.forEach((f, fi) => {
    const cx = ((fi % s.colunas) + 0.5) * C, cy = (Math.floor(fi / s.colunas) + 0.5) * C;
    const p2 = (p) => { const w = p.clone().sub(f.c); return [cx + w.dot(f.x) * k, cy - w.dot(f.y) * k]; };
    // Fio interior: lembra o friso gravado dos dados de osso.
    ctx.save();
    ctx.beginPath();
    f.idx.forEach((m, i) => { const [x, y] = p2(s.V[m]); const xx = cx + (x - cx) * 0.8, yy = cy + (y - cy) * 0.8; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); });
    ctx.closePath(); ctx.strokeStyle = paleta.friso; ctx.lineWidth = 3; ctx.globalAlpha = 0.55; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = paleta.tinta; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const escrever = (texto, x, y, ang, t) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.font = `${t * (texto.length > 1 ? 0.78 : 1)}px GrenzeGotisch_600SemiBold`;
      ctx.fillText(texto, 0, t * 0.06);
      if (texto === '6' || texto === '9') ctx.fillRect(-t * 0.16, t * 0.42, t * 0.32, t * 0.06); // distingue 6 de 9
      ctx.restore();
    };
    if (s.tipo === 'd4') {
      // Cada face mostra os três valores dos seus cantos; lê-se o valor que fica no vértice de cima.
      for (const m of f.idx) {
        const [vx, vy] = p2(s.V[m]);
        escrever(`${m + 1}`, cx + (vx - cx) * 0.58, cy + (vy - cy) * 0.58, Math.atan2(vx - cx, -(vy - cy)), tamanho * 1.3);
      }
    } else {
      escrever(rotulo(variante, s.valores[fi]), cx, cy, 0, tamanho);
    }
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: cor === 'fome' ? 0.32 : 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  cacheMat.set(chave, mat);
  return mat;
}

// ---------- Simulação ----------
function simular(dados, limites, tentativa) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0), allowSleep: true });
  world.solver.iterations = 14;
  const mDado = new CANNON.Material('dado'), mChao = new CANNON.Material('chao'), mParede = new CANNON.Material('parede');
  world.addContactMaterial(new CANNON.ContactMaterial(mDado, mChao, { friction: 0.32, restitution: 0.32 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mDado, mParede, { friction: 0.08, restitution: 0.55 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mDado, mDado, { friction: 0.2, restitution: 0.4 }));
  const plano = (pos, eixo, ang, mat) => {
    const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Plane() });
    b.position.set(...pos); b.quaternion.setFromAxisAngle(new CANNON.Vec3(...eixo), ang); world.addBody(b);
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
    const b = new CANNON.Body({
      mass: 1, material: mDado, linearDamping: 0.08, angularDamping: 0.12, allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.35,
      shape: new CANNON.ConvexPolyhedron({ vertices: s.V.map((v) => new CANNON.Vec3(v.x, v.y, v.z)), faces: s.F.map((f) => [...f.idx]) }),
    });
    b.position.set(d.inicio.p.x, d.inicio.p.y, d.inicio.p.z);
    b.quaternion.set(d.inicio.q.x, d.inicio.q.y, d.inicio.q.z, d.inicio.q.w);
    const v = d.inicio.v;
    b.velocity.set(v.x * (0.9 + rnd() * 0.2) + (rnd() - 0.5) * 3, v.y, v.z * (0.9 + rnd() * 0.2) + (rnd() - 0.5) * 3);
    b.angularVelocity.set((rnd() - 0.5) * 40, (rnd() - 0.5) * 24, (rnd() - 0.5) * 40);
    world.addBody(b);
    return b;
  });
  const max = FPS * 6, fot = corpos.map(() => new Float32Array(max * 7));
  let n = 0;
  for (; n < max; n++) {
    world.step(1 / FPS);
    corpos.forEach((b, i) => fot[i].set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], n * 7));
    if (corpos.every((b) => b.sleepState === CANNON.Body.SLEEPING)) { n++; break; }
  }
  const finais = corpos.map((b) => new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
  const encostado = dados.some((d, i) => {
    const s = solido(d.tipo);
    // No d4 o vértice de cima nunca fica alinhado com a vertical (≈0,33 de cos): só se exige que esteja pousado numa face.
    return topo(s, finais[i]).alinhamento < (s.tipo === 'd4' ? 0.94 : 0.985);
  });
  return { fot, n, finais, encostado };
}

function aleatorio(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- A mesa ----------
export async function criarMesa(host, opcoes) {
  const { cores } = opcoes;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  host.appendChild(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  const camera = new THREE.PerspectiveCamera(CAMARA.fov, 1, 1, 80);
  camera.position.set(0, CAMARA.altura, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(cores.luz, cores.sombra, 0.55));
  const sol = new THREE.DirectionalLight(cores.luz, 2.4);
  sol.position.set(-7, 26, -10); sol.castShadow = true;
  sol.shadow.mapSize.set(opcoes.compacto ? 1024 : 2048, opcoes.compacto ? 1024 : 2048);
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4;
  scene.add(sol);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: cores.sombra, opacity: 0.5 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);

  await document.fonts.load('64px GrenzeGotisch_600SemiBold');

  let limites = { x: 6, z: 8 }, largura = 1, altura = 1;
  let dados = [];        // { tipo, variante, cor, mesh, ... }
  let estado = 'vazio';  // vazio | mao | agarrado | a-espera | a-rolar | resultado
  let animacao = null, pedido = null, gesto = null, quando = 0;
  const raycaster = new THREE.Raycaster();

  function redimensionar() {
    const r = host.getBoundingClientRect();
    largura = Math.max(1, r.width); altura = Math.max(1, r.height);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura; camera.updateProjectionMatrix();
    // Paredes recolhidas: com a câmara perto, a perspetiva faz o topo de um dado encostado sair do feltro.
    const meiaZ = CAMARA.altura * Math.tan(THREE.MathUtils.degToRad(CAMARA.fov / 2));
    limites = { x: meiaZ * camera.aspect - 1.1, z: meiaZ - 1.1 };
    chao.scale.set(limites.x * 2 + 6, limites.z * 2 + 6, 1);
    const m = Math.max(limites.x, limites.z) + 3;
    Object.assign(sol.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 60 });
    sol.shadow.camera.updateProjectionMatrix();
    if (estado === 'mao') arrumarMao(false);
    desenhar();
  }

  const pontoNoPlano = (cx, cy, y) => {
    const r = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const p = new THREE.Vector3();
    raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p);
    p.x = THREE.MathUtils.clamp(p.x, -limites.x + 1, limites.x - 1); p.z = THREE.MathUtils.clamp(p.z, -limites.z + 1, limites.z - 1);
    return p;
  };

  function novoDado(def) {
    const s = solido(def.tipo);
    const mat = atlas(s, def.variante, def.cor, cores, renderer).clone();
    const mesh = new THREE.Mesh(s.geometria, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...def, s, mesh, offset: new THREE.Quaternion() };
  }
  function tirar(d) { scene.remove(d.mesh); d.mesh.material.dispose(); }

  /** Orientação pousada com o elemento i para cima (ou uma face qualquer para baixo). */
  function pousado(s, i, rnd) {
    const q = new THREE.Quaternion();
    const baixo = new THREE.Vector3(0, -1, 0);
    if (s.tipo === 'd4') {
      const f = s.F.find((f) => !f.idx.includes(i ?? 0));
      q.setFromUnitVectors(f.n, baixo);
    } else if (i == null) q.setFromUnitVectors(s.F[Math.floor(rnd() * s.F.length)].n, baixo);
    else q.setFromUnitVectors(s.F[i].n, new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 1.2).multiply(q);
  }

  /** Lugares dos dados na mão: junto à borda de baixo (o lado do jogador). */
  function lugaresMao(n) {
    const porLinha = Math.max(1, Math.floor((limites.x * 2 - 1) / 2.4)), out = [];
    for (let i = 0; i < n; i++) {
      const linha = Math.floor(i / porLinha), naLinha = Math.min(porLinha, n - linha * porLinha), col = i % porLinha;
      out.push(new THREE.Vector3((col - (naLinha - 1) / 2) * 2.4, 0, limites.z - 1.5 - linha * 2.4));
    }
    return out;
  }

  function arrumarMao(animar) {
    const rnd = aleatorio(dados.length * 31 + 3), lugares = lugaresMao(dados.length);
    dados.forEach((d, i) => {
      const q = pousado(d.s, null, rnd), alvo = lugares[i].clone().setY(d.s.inraio);
      d.offset.identity(); d.mesh.material.color.setScalar(1);
      if (!animar || opcoes.reduzirMovimento()) { d.mesh.position.copy(alvo); d.mesh.quaternion.copy(q); }
      else { d.de = { p: d.mesh.position.clone(), q: d.mesh.quaternion.clone() }; d.para = { p: alvo, q }; }
    });
    if (animar && !opcoes.reduzirMovimento()) { animacao = { tipo: 'arrumar', t0: performance.now(), dur: 250 }; ciclo(); }
    else desenhar();
  }

  /** Mostra na mesa os dados que vão ser lançados. Os que já lá estão (do lançamento anterior) ficam onde estão. */
  function definirMao(plano) {
    if (['agarrado', 'a-espera', 'a-rolar'].includes(estado)) return;
    const resto = [...dados];
    const novos = plano.slice(0, opcoes.limite).map((def) => {
      const k = resto.findIndex((d) => d.tipo === def.tipo && d.variante === def.variante && d.cor === def.cor);
      return k >= 0 ? resto.splice(k, 1)[0] : novoDado(def);
    });
    resto.forEach(tirar);
    dados = novos;
    estado = dados.length ? 'mao' : 'vazio';
    arrumarMao(true);
    opcoes.aoEstado?.(estado);
  }

  // --- Gestos: agarrar, arrastar e soltar ---
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    if (!dados.length || !['mao', 'resultado'].includes(estado)) return;
    canvas.setPointerCapture(e.pointerId);
    agarrar();
    gesto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), amostras: [{ x: e.clientX, y: e.clientY, t: performance.now() }], alvo: pontoNoPlano(e.clientX, e.clientY, ALTURA_MAO) };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!gesto || e.pointerId !== gesto.id) return;
    const t = performance.now();
    gesto.amostras.push({ x: e.clientX, y: e.clientY, t });
    while (gesto.amostras.length > 2 && t - gesto.amostras[0].t > 90) gesto.amostras.shift();
    gesto.alvo = pontoNoPlano(e.clientX, e.clientY, ALTURA_MAO);
  });
  const soltar = (e) => {
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto; gesto = null;
    const a = g.amostras[0], b = g.amostras[g.amostras.length - 1], dt = Math.max(16, b.t - a.t) / 1000;
    const toque = Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 10 && performance.now() - g.t0 < 300;
    const k = (limites.x * 2) / largura; // unidades da mesa por píxel
    let v = toque ? null : new THREE.Vector3(((b.x - a.x) / dt) * k * 0.75, -2, ((b.y - a.y) / dt) * k * 0.75);
    if (v) { const m = Math.hypot(v.x, v.z); if (m > 60) v.multiplyScalar(60 / m); if (m < 5) v = new THREE.Vector3(v.x, -4, v.z); }
    largar(v);
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  function agarrar() {
    estado = 'agarrado'; opcoes.aoEstado?.(estado);
    if (dados.length) { // juntar os dados (do resultado anterior) na mão
      const r = aleatorio(5);
      dados.forEach((d, i) => { d.offset.identity(); d.mesh.material.color.setScalar(1); const n = Math.min(4, dados.length); d.grupo = new THREE.Vector3(((i % 4) - (n - 1) / 2) * 1.9 + (r() - 0.5) * 0.4, Math.floor(i / 4) * 0.6, Math.floor(i / 4) * 1.9 - 0.6); });
    }
    pedido = { resolvido: null, erro: null };
    const p = pedido;
    opcoes.aoAgarrar().then((res) => { p.resolvido = res; if (estado === 'a-espera') lancarAgora(); }, (err) => { p.erro = err; if (estado === 'a-espera' || estado === 'agarrado') falhou(); });
    quando = performance.now();
    animacao = { tipo: 'segurar' };
    ciclo();
  }

  function largar(v) {
    if (estado !== 'agarrado') return;
    gesto = null;
    if (!v) { const r = Math.random(); v = new THREE.Vector3((r - 0.5) * 10, -2, -(19 + Math.random() * 8)); }
    estado = 'a-espera'; animacao = { tipo: 'segurar', abanar: true };
    pedido.v = v;
    if (pedido.erro) return falhou();
    if (pedido.resolvido) lancarAgora();
  }

  /** Lançamento pelo botão, pelo teclado ou por um toque: os dados saem da mão para o meio da mesa. */
  function lancar() {
    if (!dados.length || !['mao', 'resultado'].includes(estado)) return;
    agarrar();
    gesto = null;
    dados.forEach((d) => { d.mesh.position.y = Math.max(d.mesh.position.y, d.s.inraio); });
    animacao.alvo = new THREE.Vector3(0, ALTURA_MAO, limites.z - 2);
    setTimeout(() => largar(null), opcoes.reduzirMovimento() ? 0 : 120);
  }

  function falhou() {
    const err = pedido?.erro; pedido = null;
    estado = 'mao'; arrumarMao(true);
    opcoes.aoEstado?.(estado); opcoes.aoErro?.(err);
  }

  function lancarAgora() {
    const res = pedido.resolvido, v = pedido.v;
    pedido = null;
    // Os dados do servidor mandam: se a mão era diferente (p. ex. dados de bónus do d100), trocam-se as malhas.
    const resto = [...dados], centro = dados.length ? dados.reduce((a, d) => a.add(d.mesh.position), new THREE.Vector3()).divideScalar(dados.length) : new THREE.Vector3(0, ALTURA_MAO, limites.z - 2);
    const finais = res.slice(0, opcoes.limite).map((def, i) => {
      const k = resto.findIndex((d) => d.tipo === def.tipo && d.variante === def.variante && d.cor === def.cor);
      const d = k >= 0 ? resto.splice(k, 1)[0] : Object.assign(novoDado(def), {});
      if (k < 0) { d.mesh.position.copy(centro).add(new THREE.Vector3((i % 4 - 1.5) * 1.4, 0, Math.floor(i / 4) * 1.4)); d.mesh.quaternion.random(); }
      return Object.assign(d, { valor: def.valor, descartado: def.descartado });
    });
    resto.forEach(tirar);
    dados = finais;

    if (opcoes.reduzirMovimento()) {
      // Sem física: os dados aparecem logo pousados, em fila, com o valor para cima.
      const rnd = aleatorio(11), lugares = lugaresMao(dados.length);
      dados.forEach((d, i) => {
        const el = elementoDoValor(d.s, valorDaFace(d.variante, d.valor));
        d.offset.identity(); d.mesh.quaternion.copy(pousado(d.s, el, rnd));
        d.mesh.position.copy(lugares[i]).setZ(lugares[i].z - limites.z + 1.5).setY(d.s.inraio);
        d.mesh.material.color.setScalar(d.descartado ? 0.42 : 1);
      });
      estado = 'resultado'; animacao = null; desenhar();
      opcoes.aoEstado?.(estado); opcoes.aoAssentar?.();
      return;
    }

    const limitesSim = { x: limites.x, z: limites.z };
    let sim;
    for (let t = 0; t < 6; t++) {
      sim = simular(dados.map((d) => ({ tipo: d.tipo, inicio: { p: d.mesh.position.clone().setY(Math.max(d.mesh.position.y, ALTURA_MAO)), q: d.mesh.quaternion.clone(), v } })), limitesSim, t);
      if (!sim.encostado) break;
    }
    dados.forEach((d, i) => {
      const caiu = topo(d.s, sim.finais[i]).i;
      const quer = elementoDoValor(d.s, valorDaFace(d.variante, d.valor));
      d.offset = simetria(d.s, quer, caiu);
      d.fot = sim.fot[i];
    });
    estado = 'a-rolar'; opcoes.aoEstado?.(estado);
    animacao = { tipo: 'rolar', t0: performance.now(), n: sim.n };
    ciclo();
  }

  // --- Ciclo de desenho: só corre quando há movimento ---
  let pedidoFrame = 0, ultimo = performance.now();
  function ciclo() { if (!pedidoFrame) pedidoFrame = requestAnimationFrame(passo); }
  function desenhar() { renderer.render(scene, camera); }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function passo(agora) {
    pedidoFrame = 0;
    const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    let continuar = false;
    if (animacao?.tipo === 'arrumar') {
      const t = Math.min(1, (agora - animacao.t0) / animacao.dur), e = 1 - Math.pow(1 - t, 3);
      dados.forEach((d) => { if (d.de) { d.mesh.position.lerpVectors(d.de.p, d.para.p, e); d.mesh.quaternion.slerpQuaternions(d.de.q, d.para.q, e); } });
      continuar = t < 1;
      if (!continuar) animacao = null;
    } else if (animacao?.tipo === 'segurar') {
      const alvo = gesto?.alvo ?? animacao.alvo ?? null;
      const f = 1 - Math.exp(-dt * 18), t = (agora - quando) / 1000;
      dados.forEach((d, i) => {
        if (alvo) {
          const p = alvo.clone().add(d.grupo ?? new THREE.Vector3());
          d.mesh.position.lerp(p, f);
        } else d.mesh.position.y += (ALTURA_MAO - d.mesh.position.y) * f;
        // Na mão os dados rodam devagar; à espera do servidor, abanam (feedback de que o lançamento está a sair).
        const w = animacao.abanar ? 9 : 1.6;
        d.mesh.quaternion.multiply(qa.setFromEuler(new THREE.Euler(Math.sin(t * w + i) * dt * (animacao.abanar ? 6 : 1.2), dt * (animacao.abanar ? 4 : 0.8), Math.cos(t * w + i) * dt * (animacao.abanar ? 6 : 1.2))));
      });
      continuar = true;
    } else if (animacao?.tipo === 'rolar') {
      const fpos = ((agora - animacao.t0) / 1000) * FPS, i = Math.min(animacao.n - 1, Math.floor(fpos)), j = Math.min(animacao.n - 1, i + 1), a = fpos - Math.floor(fpos);
      dados.forEach((d) => {
        const F = d.fot, o = i * 7, p = j * 7;
        d.mesh.position.set(F[o] + (F[p] - F[o]) * a, F[o + 1] + (F[p + 1] - F[o + 1]) * a, F[o + 2] + (F[p + 2] - F[o + 2]) * a);
        qa.set(F[o + 3], F[o + 4], F[o + 5], F[o + 6]); qb.set(F[p + 3], F[p + 4], F[p + 5], F[p + 6]);
        d.mesh.quaternion.slerpQuaternions(qa, qb, a).multiply(d.offset);
      });
      if (fpos >= animacao.n - 1) {
        animacao = { tipo: 'escurecer', t0: agora };
        estado = 'resultado'; opcoes.aoEstado?.(estado); opcoes.aoAssentar?.();
      }
      continuar = true;
    } else if (animacao?.tipo === 'escurecer') {
      // Os dados que não contam (kh/kl, bónus do d100) escurecem depois de parar.
      const t = Math.min(1, (agora - animacao.t0) / 300);
      dados.forEach((d) => d.descartado && d.mesh.material.color.setScalar(1 - 0.58 * t));
      continuar = t < 1;
      if (!continuar) animacao = null;
    }
    desenhar();
    if (continuar) ciclo();
  }

  const ro = new ResizeObserver(redimensionar);
  ro.observe(host);
  redimensionar();

  return {
    definirMao,
    lancar,
    limpar() { if (['agarrado', 'a-espera', 'a-rolar'].includes(estado)) return; dados.forEach(tirar); dados = []; estado = 'vazio'; desenhar(); opcoes.aoEstado?.(estado); },
    get estado() { return estado; },
    /** Verificação: o que se lê na face de cima de cada dado (deve bater com o servidor). */
    leituras() { return dados.map((d) => { const t = topo(d.s, d.mesh.quaternion); const v = d.s.tipo === 'd4' ? t.i + 1 : d.s.valores[t.i]; return { tipo: d.tipo, variante: d.variante, lido: rotulo(d.variante, v), servidor: rotulo(d.variante, valorDaFace(d.variante, d.valor)), alinhamento: +t.alinhamento.toFixed(3) }; }); },
    destruir() { ro.disconnect(); cancelAnimationFrame(pedidoFrame); renderer.dispose(); canvas.remove(); },
    /** Para o documento: exporta o atlas de um dado como PNG (o mesmo que a app nativa carrega). */
    atlasPNG(tipo, variante = 'normal', cor = 'osso') { return atlas(solido(tipo), variante, cor, cores, renderer).map.image.toDataURL('image/png'); },
  };
}
// Exportados para a verificação automática (leituras) e para gerar os atlas da app nativa.
export { solido, simetria, topo };
