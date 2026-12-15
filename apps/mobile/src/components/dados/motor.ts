/**
 * Motor da mesa de dados 3D (three.js + cannon-es), igual na web e no telemóvel.
 * Não sabe nada de DOM nem de React Native: recebe um WebGLRenderer já criado, o tamanho e os
 * toques em coordenadas locais. O resultado vem sempre de `aoAgarrar` (o servidor).
 */
import * as THREE from 'three';
import type { CorDado } from '@alethea/tokens';
import { type CorDadoNome, type DadoDef, type Variante, valorDaFace } from '@/lib/dados/mao';
import { FPS, simularPorPartes } from '@/lib/dados/simular';
import { aleatorio, elementoDoValor, malhaChanfrada, type Solido, simetria, solido, topo, valorDoElemento } from '@/lib/dados/solidos';

export type EstadoMesa = 'vazio' | 'mao' | 'agarrado' | 'a-espera' | 'a-rolar' | 'resultado';
export type CoresMesa = { luz: string; sombra: string; dado: Record<CorDadoNome, CorDado> };

export type OpcoesMotor = {
  renderer: THREE.WebGLRenderer;
  cores: CoresMesa;
  /** Máximo de dados em simultâneo na mesa (12 no telemóvel, 20 no PC). */
  limite: number;
  compacto: boolean;
  /** Textura (atlas) de um dado: uma célula por face e uma livre para os chanfros. */
  textura: (s: Solido, variante: Variante, cor: CorDadoNome) => THREE.Texture;
  /** Ambiente de reflexos (só na web; no telemóvel fica a luz direta). */
  ambiente?: THREE.Texture | null;
  material: 'fisico' | 'padrao';
  reduzirMovimento: () => boolean;
  /** Pedido ao servidor: chamado quando os dados são agarrados (agarrar já é lançar). */
  aoAgarrar: () => Promise<DadoDef[]>;
  aoAssentar: () => void;
  aoErro: (erro: unknown) => void;
  aoEstado: (estado: EstadoMesa) => void;
  /** Depois de cada desenho (o expo-gl precisa de `endFrameEXP`). */
  aposDesenhar?: () => void;
};

const ALTURA_MAO = 3.2;
const CAMARA = { fov: 30, altura: 16 };
/** Margem das paredes para dentro da borda visível: com a câmara perto, a perspetiva punha dados fora do feltro. */
const MARGEM = 1.1;
/**
 * Chão que cada dado precisa para assentar deitado (um dado tem ~2 unidades). Com menos, os dados ficam
 * encostados uns aos outros, nunca param e a simulação repete até ao fim. Num telemóvel isso congelava a app.
 */
const AREA_POR_DADO = 16;
const ALTURA_MAX = 34;

/**
 * Altura da câmara e meias medidas do chão para n dados: a altura de omissão, ou mais alta (dados mais
 * pequenos no ecrã) quando a mesa é pequena para eles. As paredes ficam na borda visível, menos a margem.
 */
export function mesaParaDados(n: number, aspeto: number) {
  const tg = Math.tan(THREE.MathUtils.degToRad(CAMARA.fov / 2));
  const medir = (h: number) => ({ altura: h, x: Math.max(1.5, h * tg * aspeto - MARGEM), z: Math.max(1.5, h * tg - MARGEM) });
  let m = medir(CAMARA.altura);
  while (m.altura < ALTURA_MAX && 4 * m.x * m.z < n * AREA_POR_DADO) m = medir(m.altura + 0.5);
  return m;
}

type Dado = DadoDef & {
  s: Solido;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  offset: THREE.Quaternion;
  grupo?: THREE.Vector3;
  de?: { p: THREE.Vector3; q: THREE.Quaternion };
  para?: { p: THREE.Vector3; q: THREE.Quaternion };
  fot?: Float32Array;
};
type Animacao =
  | { tipo: 'arrumar'; t0: number; dur: number }
  | { tipo: 'segurar'; abanar?: boolean; alvo?: THREE.Vector3 }
  | { tipo: 'rolar'; t0: number; n: number }
  | { tipo: 'escurecer'; t0: number }
  | null;
type Pedido = { resolvido: DadoDef[] | null; erro: unknown; falhou: boolean; v?: THREE.Vector3 };
type Gesto = { x0: number; y0: number; t0: number; amostras: { x: number; y: number; t: number }[]; alvo: THREE.Vector3 };

const geometrias = new Map<string, THREE.BufferGeometry>();
const geometria = (s: Solido) => {
  if (!geometrias.has(s.tipo)) geometrias.set(s.tipo, malhaChanfrada(s));
  return geometrias.get(s.tipo)!;
};
const agora = () => performance.now();
const OCUPADO: EstadoMesa[] = ['agarrado', 'a-espera', 'a-rolar'];

export function criarMotor(o: OpcoesMotor) {
  const { renderer, cores } = o;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  if (o.ambiente) { scene.environment = o.ambiente; scene.environmentIntensity = 0.32; }
  const camera = new THREE.PerspectiveCamera(CAMARA.fov, 1, 1, 80);
  camera.position.set(0, CAMARA.altura, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(cores.luz, cores.sombra, o.ambiente ? 0.55 : 1.1));
  const sol = new THREE.DirectionalLight(cores.luz, 2.4);
  sol.position.set(-7, 26, -10);
  sol.castShadow = true;
  const mapa = o.compacto ? 1024 : 2048;
  sol.shadow.mapSize.set(mapa, mapa);
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4;
  scene.add(sol);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: cores.sombra, opacity: 0.5 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  scene.add(chao);

  const materiais = new Map<string, THREE.MeshStandardMaterial>();
  const material = (s: Solido, variante: Variante, cor: CorDadoNome) => {
    const chave = `${s.tipo}|${variante}|${cor}`;
    if (!materiais.has(chave)) {
      const map = o.textura(s, variante, cor);
      materiais.set(chave, o.material === 'fisico'
        ? new THREE.MeshPhysicalMaterial({ map, roughness: cor === 'fome' ? 0.32 : 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 })
        : new THREE.MeshStandardMaterial({ map, roughness: 0.4 }));
    }
    return materiais.get(chave)!;
  };

  let limites = { x: 6, z: 8 }, largura = 1, altura = 1;
  let dados: Dado[] = [];
  let estado: EstadoMesa = 'vazio';
  let animacao: Animacao = null, pedido: Pedido | null = null, gesto: Gesto | null = null, quando = 0;
  let destruido = false;
  const raycaster = new THREE.Raycaster();

  const mudar = (e: EstadoMesa) => { estado = e; o.aoEstado(e); };

  /** Afasta ou aproxima a câmara para n dados, e as paredes acompanham a borda visível. */
  function enquadrar(n: number) {
    const m0 = mesaParaDados(n, camera.aspect);
    camera.position.y = m0.altura;
    camera.updateProjectionMatrix();
    limites = { x: m0.x, z: m0.z };
    chao.scale.set(limites.x * 2 + 6, limites.z * 2 + 6, 1);
    const m = Math.max(limites.x, limites.z) + 3;
    Object.assign(sol.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 70 });
    sol.shadow.camera.updateProjectionMatrix();
  }

  function redimensionar(l: number, a: number) {
    largura = Math.max(1, l); altura = Math.max(1, a);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    enquadrar(dados.length);
    if (estado === 'mao') arrumarMao(false);
    desenhar();
  }

  const pontoNoPlano = (x: number, y: number, h: number) => {
    raycaster.setFromCamera(new THREE.Vector2((x / largura) * 2 - 1, -(y / altura) * 2 + 1), camera);
    const p = new THREE.Vector3();
    raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -h), p);
    p.x = THREE.MathUtils.clamp(p.x, -limites.x + 1, limites.x - 1);
    p.z = THREE.MathUtils.clamp(p.z, -limites.z + 1, limites.z - 1);
    return p;
  };

  function novoDado(def: DadoDef): Dado {
    const s = solido(def.tipo);
    const mesh = new THREE.Mesh(geometria(s), material(s, def.variante, def.cor).clone());
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...def, s, mesh, offset: new THREE.Quaternion() };
  }
  function tirar(d: Dado) { scene.remove(d.mesh); d.mesh.material.dispose(); }
  const mesmo = (a: DadoDef, b: DadoDef) => a.tipo === b.tipo && a.variante === b.variante && a.cor === b.cor;

  /** Orientação pousada com o elemento i para cima (ou uma face qualquer para baixo). */
  function pousado(s: Solido, i: number | null, rnd: () => number) {
    const q = new THREE.Quaternion(), baixo = new THREE.Vector3(0, -1, 0);
    if (s.tipo === 'd4') q.setFromUnitVectors(s.F.find((f) => !f.idx.includes(i ?? 0))!.n, baixo);
    else if (i == null) q.setFromUnitVectors(s.F[Math.floor(rnd() * s.F.length)].n, baixo);
    else q.setFromUnitVectors(s.F[i].n, new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 1.2).multiply(q);
  }

  /** Lugares dos dados na mão: junto à borda de baixo (o lado do jogador). */
  function lugaresMao(n: number) {
    const passo = 2.4, porLinha = Math.max(1, Math.floor((limites.x * 2 - 0.4) / passo)), out: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const linha = Math.floor(i / porLinha), naLinha = Math.min(porLinha, n - linha * porLinha), col = i % porLinha;
      out.push(new THREE.Vector3((col - (naLinha - 1) / 2) * passo, 0, limites.z - 1.3 - linha * passo));
    }
    return out;
  }

  function arrumarMao(animar: boolean) {
    const rnd = aleatorio(dados.length * 31 + 3), lugares = lugaresMao(dados.length);
    const comAnimacao = animar && !o.reduzirMovimento();
    dados.forEach((d, i) => {
      const q = pousado(d.s, null, rnd), alvo = lugares[i].clone().setY(d.s.inraio);
      d.offset.identity(); d.mesh.material.color.setScalar(1);
      if (!comAnimacao) { d.mesh.position.copy(alvo); d.mesh.quaternion.copy(q); }
      else { d.de = { p: d.mesh.position.clone(), q: d.mesh.quaternion.clone() }; d.para = { p: alvo, q }; }
    });
    if (comAnimacao) { animacao = { tipo: 'arrumar', t0: agora(), dur: 250 }; ciclo(); } else desenhar();
  }

  /** Mostra os dados que vão ser lançados. Os que já lá estão (do lançamento anterior) mantêm-se. */
  function definirMao(plano: DadoDef[]) {
    if (destruido || OCUPADO.includes(estado)) return;
    const resto = [...dados];
    const novos = plano.slice(0, o.limite).map((def) => {
      const k = resto.findIndex((d) => mesmo(d, def));
      return k >= 0 ? resto.splice(k, 1)[0] : novoDado(def);
    });
    resto.forEach(tirar);
    dados = novos;
    enquadrar(dados.length);
    mudar(dados.length ? 'mao' : 'vazio');
    arrumarMao(true);
  }

  function agarrar() {
    mudar('agarrado');
    const r = aleatorio(5), n = Math.min(4, dados.length);
    dados.forEach((d, i) => {
      d.offset.identity(); d.mesh.material.color.setScalar(1);
      d.grupo = new THREE.Vector3(((i % 4) - (n - 1) / 2) * 1.9 + (r() - 0.5) * 0.4, Math.floor(i / 4) * 0.6, Math.floor(i / 4) * 1.9 - 0.6);
    });
    const p: Pedido = { resolvido: null, erro: null, falhou: false };
    pedido = p;
    o.aoAgarrar().then(
      (res) => { if (destruido || pedido !== p) return; p.resolvido = res; if (estado === 'a-espera') lancarAgora(); },
      (err) => { if (destruido || pedido !== p) return; p.erro = err; p.falhou = true; if (estado === 'a-espera') falhou(); },
    );
    quando = agora();
    animacao = { tipo: 'segurar' };
    ciclo();
  }

  function largar(v: THREE.Vector3 | null) {
    if (destruido || estado !== 'agarrado' || !pedido) return;
    gesto = null;
    const vel = v ?? new THREE.Vector3((Math.random() - 0.5) * 10, -2, -(19 + Math.random() * 8));
    mudar('a-espera');
    animacao = { tipo: 'segurar', abanar: true };
    pedido.v = vel;
    if (pedido.falhou) falhou();
    else if (pedido.resolvido) lancarAgora();
  }

  function falhou() {
    if (destruido) return;
    const err = pedido?.erro;
    pedido = null;
    mudar(dados.length ? 'mao' : 'vazio');
    arrumarMao(true);
    o.aoErro(err);
  }

  function lancarAgora() {
    if (destruido || !pedido?.resolvido) return;
    const res = pedido.resolvido, v = pedido.v ?? new THREE.Vector3(0, -2, -22);
    pedido = null;
    // Os dados do servidor mandam: se a mão era diferente, trocam-se as malhas.
    const resto = [...dados];
    const centro = dados.length
      ? dados.reduce((a, d) => a.add(d.mesh.position), new THREE.Vector3()).divideScalar(dados.length)
      : new THREE.Vector3(0, ALTURA_MAO, limites.z - 2);
    dados = res.slice(0, o.limite).map((def, i) => {
      const k = resto.findIndex((d) => mesmo(d, def));
      const d = k >= 0 ? resto.splice(k, 1)[0] : novoDado(def);
      if (k < 0) {
        d.mesh.position.copy(centro).add(new THREE.Vector3(((i % 4) - 1.5) * 1.4, 0, Math.floor(i / 4) * 1.4));
        d.mesh.quaternion.random();
      }
      return Object.assign(d, { valor: def.valor, descartado: def.descartado });
    });
    resto.forEach(tirar);
    // O servidor pode devolver mais dados do que a mão mostrava (d100 em dezenas e unidades, por exemplo).
    enquadrar(dados.length);

    const elemento = (d: Dado) => elementoDoValor(d.s, valorDaFace(d.variante, d.valor ?? 1));
    if (o.reduzirMovimento()) {
      // Sem física: os dados aparecem logo pousados, em fila, com o valor para cima.
      const rnd = aleatorio(11), lugares = lugaresMao(dados.length);
      dados.forEach((d, i) => {
        d.offset.identity();
        d.mesh.quaternion.copy(pousado(d.s, elemento(d), rnd));
        d.mesh.position.set(lugares[i].x, d.s.inraio, lugares[i].z - limites.z + 1.3);
        d.mesh.material.color.setScalar(d.descartado ? 0.42 : 1);
      });
      animacao = null;
      mudar('resultado');
      desenhar();
      o.aoAssentar();
      return;
    }

    // A física corre aos bocados: entretanto os dados continuam a abanar na mão e o ecrã responde.
    const lancados = dados;
    void simularPorPartes(lancados.map((d) => ({
      tipo: d.tipo, p: d.mesh.position.clone().setY(Math.max(d.mesh.position.y, ALTURA_MAO)), q: d.mesh.quaternion.clone(), v,
    })), limites, { fatia: 8, cancelado: () => destruido || dados !== lancados }).then((sim) => {
      if (!sim || destruido || dados !== lancados) return;
      lancados.forEach((d, i) => {
        d.offset = simetria(d.s, elemento(d), topo(d.s, sim.finais[i]).i);
        d.fot = sim.fot[i];
      });
      mudar('a-rolar');
      animacao = { tipo: 'rolar', t0: agora(), n: sim.n };
      ciclo();
    });
  }

  // --- Ciclo de desenho: só corre quando há movimento ---
  let pedidoFrame = 0, ultimo = agora();
  function ciclo() { if (!pedidoFrame && !destruido) pedidoFrame = requestAnimationFrame(passo); }
  function desenhar() {
    if (destruido) return;
    renderer.render(scene, camera);
    o.aposDesenhar?.();
  }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
  function passo(t: number) {
    pedidoFrame = 0;
    const dt = Math.min(0.05, (t - ultimo) / 1000);
    ultimo = t;
    let continuar = false;
    const a = animacao;
    if (a?.tipo === 'arrumar') {
      const k = Math.min(1, (agora() - a.t0) / a.dur), e = 1 - Math.pow(1 - k, 3);
      dados.forEach((d) => { if (d.de && d.para) { d.mesh.position.lerpVectors(d.de.p, d.para.p, e); d.mesh.quaternion.slerpQuaternions(d.de.q, d.para.q, e); } });
      continuar = k < 1;
      if (!continuar) animacao = null;
    } else if (a?.tipo === 'segurar') {
      const alvo = gesto?.alvo ?? a.alvo ?? null;
      const f = 1 - Math.exp(-dt * 18), s = (agora() - quando) / 1000;
      dados.forEach((d, i) => {
        if (alvo) d.mesh.position.lerp(alvo.clone().add(d.grupo ?? new THREE.Vector3()), f);
        else d.mesh.position.y += (ALTURA_MAO - d.mesh.position.y) * f;
        // Na mão os dados rodam devagar; à espera do servidor, abanam (o lançamento está a sair).
        const w = a.abanar ? 9 : 1.6, amp = a.abanar ? 6 : 1.2;
        d.mesh.quaternion.multiply(qa.setFromEuler(eu.set(Math.sin(s * w + i) * dt * amp, dt * (a.abanar ? 4 : 0.8), Math.cos(s * w + i) * dt * amp)));
      });
      continuar = true;
    } else if (a?.tipo === 'rolar') {
      const fpos = ((agora() - a.t0) / 1000) * FPS, i = Math.min(a.n - 1, Math.floor(fpos)), j = Math.min(a.n - 1, i + 1), k = fpos - Math.floor(fpos);
      dados.forEach((d) => {
        const F = d.fot!, p0 = i * 7, p1 = j * 7;
        d.mesh.position.set(F[p0] + (F[p1] - F[p0]) * k, F[p0 + 1] + (F[p1 + 1] - F[p0 + 1]) * k, F[p0 + 2] + (F[p1 + 2] - F[p0 + 2]) * k);
        qa.set(F[p0 + 3], F[p0 + 4], F[p0 + 5], F[p0 + 6]);
        qb.set(F[p1 + 3], F[p1 + 4], F[p1 + 5], F[p1 + 6]);
        d.mesh.quaternion.slerpQuaternions(qa, qb, k).multiply(d.offset);
      });
      if (fpos >= a.n - 1) {
        animacao = { tipo: 'escurecer', t0: agora() };
        mudar('resultado');
        o.aoAssentar();
      }
      continuar = true;
    } else if (a?.tipo === 'escurecer') {
      // Os dados que não contam (kh/kl, bónus do d100) escurecem depois de parar.
      const k = Math.min(1, (agora() - a.t0) / 300);
      dados.forEach((d) => { if (d.descartado) d.mesh.material.color.setScalar(1 - 0.58 * k); });
      continuar = k < 1;
      if (!continuar) animacao = null;
    }
    desenhar();
    if (continuar) ciclo();
  }

  const podeAgarrar = () => !destruido && dados.length > 0 && (estado === 'mao' || estado === 'resultado');

  return {
    redimensionar,
    definirMao,
    get estado() { return estado; },
    /** Lançamento pelo botão, pelo teclado ou por um toque: os dados saem da mão para o meio da mesa. */
    lancar() {
      if (!podeAgarrar()) return false;
      agarrar();
      gesto = null;
      dados.forEach((d) => { d.mesh.position.y = Math.max(d.mesh.position.y, d.s.inraio); });
      if (animacao?.tipo === 'segurar') animacao.alvo = new THREE.Vector3(0, ALTURA_MAO, limites.z - 2);
      setTimeout(() => largar(null), o.reduzirMovimento() ? 0 : 120);
      return true;
    },
    /** Telemóvel a abanar: agarra os dados sem dedo e chocalham na mão (o pedido ao servidor sai já). */
    agitar() {
      if (!podeAgarrar()) return false;
      agarrar();
      gesto = null;
      if (animacao?.tipo === 'segurar') { animacao.alvo = new THREE.Vector3(0, ALTURA_MAO, limites.z - 2); animacao.abanar = true; }
      return true;
    },
    /** Parou de abanar: os dados saem para o fundo da mesa, desviados para o lado do último abanão (-1 a 1). */
    atirar(lado: number) {
      if (estado !== 'agarrado' || gesto) return;
      largar(new THREE.Vector3(Math.max(-1, Math.min(1, lado)) * 12 + (Math.random() - 0.5) * 4, -2, -(22 + Math.random() * 8)));
    },
    /** Dedo ou rato em baixo na mesa: agarra os dados (e o pedido ao servidor sai já). */
    tocar(x: number, y: number) {
      if (!podeAgarrar()) return false;
      agarrar();
      const t = agora();
      gesto = { x0: x, y0: y, t0: t, amostras: [{ x, y, t }], alvo: pontoNoPlano(x, y, ALTURA_MAO) };
      return true;
    },
    mover(x: number, y: number) {
      if (!gesto) return;
      const t = agora();
      gesto.amostras.push({ x, y, t });
      while (gesto.amostras.length > 2 && t - gesto.amostras[0].t > 90) gesto.amostras.shift();
      gesto.alvo = pontoNoPlano(x, y, ALTURA_MAO);
    },
    /** Soltar: a velocidade é a dos últimos 90 ms do gesto. Um toque curto lança para o meio. */
    soltar(x: number, y: number) {
      if (!gesto) return;
      const g = gesto;
      gesto = null;
      const a = g.amostras[0], b = g.amostras[g.amostras.length - 1], dt = Math.max(16, b.t - a.t) / 1000;
      const toque = Math.hypot(x - g.x0, y - g.y0) < 10 && agora() - g.t0 < 300;
      const k = (limites.x * 2) / largura; // unidades da mesa por píxel
      let v: THREE.Vector3 | null = toque ? null : new THREE.Vector3(((b.x - a.x) / dt) * k * 0.75, -2, ((b.y - a.y) / dt) * k * 0.75);
      if (v) {
        const m = Math.hypot(v.x, v.z);
        if (m > 60) v.multiplyScalar(60 / m);
        if (m < 5) v = new THREE.Vector3(v.x, -4, v.z);
      }
      largar(v);
    },
    limpar() {
      if (OCUPADO.includes(estado)) return;
      dados.forEach(tirar);
      dados = [];
      mudar('vazio');
      desenhar();
    },
    /** Verificação: o que se lê na face de cima de cada dado e o que o servidor mandou. */
    leituras() {
      return dados.map((d) => {
        const t = topo(d.s, d.mesh.quaternion);
        return { tipo: d.tipo, variante: d.variante, lido: valorDoElemento(d.s, t.i), servidor: valorDaFace(d.variante, d.valor ?? 0), alinhamento: t.alinhamento };
      });
    },
    /** Liberta tudo. Um motor destruído não lança, não desenha e ignora respostas que ainda cheguem. */
    destruir() {
      destruido = true;
      cancelAnimationFrame(pedidoFrame);
      dados.forEach(tirar);
      dados = [];
      pedido = null; gesto = null; animacao = null;
      estado = 'vazio';
      materiais.forEach((m) => { m.map?.dispose(); m.dispose(); });
      o.ambiente?.dispose();
      chao.geometry.dispose(); chao.material.dispose();
      renderer.dispose();
    },
  };
}

export type Motor = ReturnType<typeof criarMotor>;
