// Mede quanto demora uma mudança no combate a chegar a toda a mesa (RNF04: menos de 1 s).
//   node infra/scripts/medir-latencia.mjs [ligações] [mudanças]     (por omissão: 20 e 50)
// Usa o gateway em API (http://localhost:8080). Cria duas contas de teste e apaga-as no fim.
const API = process.env.API ?? 'http://localhost:8080';
const [LIGACOES, MUDANCAS] = [Number(process.argv[2] ?? 20), Number(process.argv[3] ?? 50)];
const marca = Date.now().toString(36);

async function pedir(metodo, caminho, token, corpo) {
  const res = await fetch(API + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: corpo && JSON.stringify(corpo),
  });
  const dados = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(`${metodo} ${caminho}: ${res.status} ${dados?.message}`);
  return { dados, replica: res.headers.get('x-instance') };
}
const conta = async (nome) => (await pedir('POST', '/api/auth/register', null, { username: `${nome}${marca}`, email: `${nome}${marca}@alethea.pt`, password: 'segredo123' })).dados.accessToken;
const percentil = (l, p) => l[Math.min(l.length - 1, Math.ceil(l.length * p) - 1)];

const mestre = await conta('lat_m');
const jogador = await conta('lat_j');
try {
  const campanha = (await pedir('POST', '/api/campaigns', mestre, { name: 'Latência', system: 'Ordem Paranormal' })).dados;
  await pedir('POST', '/api/campaigns/join', jogador, { code: campanha.joinCode });
  let combate = (await pedir('POST', '/api/combates', mestre, { campaignId: campanha.id })).dados;
  combate = (await pedir('POST', `/api/combates/${combate.id}/combatentes`, mestre, { versao: combate.versao, combatentes: [{ nome: 'A', pvMaximo: 10 }, { nome: 'B', pvMaximo: 10 }] })).dados;

  const chegadas = new Map(); // versão → instantes de chegada
  const ligacoes = await Promise.all(Array.from({ length: LIGACOES }, () => new Promise((ok, falha) => {
    const ws = new WebSocket(`${API.replace(/^http/, 'ws')}/api/combates/ws`);
    ws.onopen = () => ws.send(JSON.stringify({ token: jogador, campaignId: campanha.id }));
    ws.onmessage = (m) => {
      const { versao } = JSON.parse(m.data).combate;
      if (!ws.vistas) ws.vistas = new Set();
      if (!ws.vistas.has(versao)) { ws.vistas.add(versao); chegadas.set(versao, [...(chegadas.get(versao) ?? []), performance.now()]); }
      ok(ws);
    };
    ws.onclose = (e) => falha(new Error(`ligação fechada: ${e.code} ${e.reason}`));
  })));

  const tempos = [];
  const replicas = new Set();
  let perdidas = 0;
  for (let i = 0; i < MUDANCAS; i++) {
    const inicio = performance.now();
    const r = await pedir('POST', `/api/combates/${combate.id}/turno`, mestre, { versao: combate.versao });
    combate = r.dados;
    replicas.add(r.replica);
    for (let t = 0; t < 200 && (chegadas.get(combate.versao)?.length ?? 0) < LIGACOES; t++) await new Promise((ok) => setTimeout(ok, 10));
    const l = chegadas.get(combate.versao) ?? [];
    perdidas += LIGACOES - l.length;
    tempos.push(...l.map((t) => t - inicio));
  }
  for (const ws of ligacoes) { ws.onclose = null; ws.close(); }

  tempos.sort((a, b) => a - b);
  const p95 = percentil(tempos, 0.95);
  console.log(`${LIGACOES} ligações, ${MUDANCAS} mudanças, escritas por ${replicas.size} réplica(s)`);
  console.log(`do pedido à chegada: mediana ${percentil(tempos, 0.5).toFixed(0)} ms · p95 ${p95.toFixed(0)} ms · máximo ${tempos.at(-1).toFixed(0)} ms · por chegar em 2 s: ${perdidas}`);
  if (perdidas || p95 >= 1000) { console.log('RNF04 não cumprido.'); process.exitCode = 1; } else console.log('RNF04 cumprido (p95 < 1 s).');
} finally {
  await pedir('DELETE', '/api/users/me', jogador);
  await pedir('DELETE', '/api/users/me', mestre);
}
