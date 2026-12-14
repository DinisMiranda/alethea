// Ecrã Dados do protótipo: compor o lançamento, pedir o resultado ao "servidor" e mostrar.
// O servidor é simulado aqui com a mesma forma de resposta de POST /api/dice/rolls.
const P = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const LADOS = [4, 6, 8, 10, 12, 20, 100];
const reduzir = { forcado: P.get('rm') === '1' };
const reduzirMovimento = () => reduzir.forcado || matchMedia('(prefers-reduced-motion: reduce)').matches;
const sim = { falhar: P.get('falhar') === '1', latencia: P.has('latencia') ? +P.get('latencia') : null };
if (P.get('tema')) document.documentElement.dataset.tema = P.get('tema');
if (P.get('quadro')) document.body.classList.add('quadro');

// ---------- Expressões (o mesmo formato que o serviço Dados aceita) ----------
const TERMO = /([+-]?)(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))/iy;
function ler(expr) {
  const e = expr.replace(/\s+/g, '').toLowerCase();
  const termos = [];
  let pos = 0;
  while (pos < e.length) {
    TERMO.lastIndex = pos;
    const m = TERMO.exec(e);
    if (!m || m.index !== pos || m[0] === '' || (termos.length && !m[1])) return { termos, erro: `Não percebi a expressão perto de '${e.slice(pos, pos + 6)}'.` };
    const sinal = m[1] === '-' ? -1 : 1;
    if (m[6]) termos.push({ sinal, k: +m[6] });
    else {
      const n = m[2] ? +m[2] : 1, lados = +m[3];
      if (![2, 3, 4, 6, 8, 10, 12, 20, 100].includes(lados)) return { termos, erro: `Não há dados de ${lados} lados.` };
      if (n < 1 || n > 100) return { termos, erro: 'Podes lançar entre 1 e 100 dados de cada vez.' };
      termos.push({ sinal, n, lados, keep: m[4], kn: m[5] ? +m[5] : null });
    }
    pos = TERMO.lastIndex;
  }
  return { termos, erro: null };
}
const escrever = (termos) => termos.map((t, i) => {
  const s = t.sinal < 0 ? '-' : i ? '+' : '';
  return s + (t.lados ? `${t.n}d${t.lados}${t.keep ? t.keep + t.kn : ''}` : t.k);
}).join('').replace(/([+-])/g, ' $1 ').replace(/^ - /, '-').trim();
const bonito = (expr) => expr.replace(/\s*\+\s*/g, ' + ').replace(/\s*-\s*/g, ' − ').replace(/kh1/g, ' fica o maior').replace(/kl1/g, ' fica o menor');

// ---------- "Servidor" (simulado) ----------
const rolar = (lados) => 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % lados);
function servidor(corpo) {
  const espera = sim.latencia ?? 150 + Math.random() * 450;
  return new Promise((ok, falha) => setTimeout(() => {
    if (sim.falhar) return falha(new Error('Sem ligação ao serviço Dados.'));
    const base = { id: crypto.randomUUID(), label: corpo.label ?? null, createdAt: new Date().toISOString() };
    if (corpo.mode === 'pool') {
      const dados = Array.from({ length: corpo.n }, () => rolar(10)), fome = dados.slice(0, corpo.hunger), normais = dados.slice(corpo.hunger);
      const pares = Math.floor(dados.filter((d) => d === 10).length / 2), sucessos = dados.filter((d) => d >= 6).length + 2 * pares;
      const passou = sucessos >= corpo.difficulty;
      const grau = pares && passou ? (fome.includes(10) ? 'critico_confuso' : 'critico') : passou ? 'sucesso' : fome.includes(1) ? 'falha_bestial' : 'falha';
      return ok({ ...base, expression: `${corpo.n}d10`, total: sucessos, detail: { terms: [
        { expression: `${normais.length}d10`, sign: 1, rolls: normais, kept: [], value: sucessos },
        { expression: `${fome.length}d10 fome`, sign: 1, rolls: fome, kept: [], value: 0 }],
        resultado: { modo: 'pool', sucessos, alvo: corpo.difficulty, grau, fome } } });
    }
    if (corpo.mode === 'd100') {
      const u = rolar(10) - 1, dez = Array.from({ length: 1 + corpo.bonusDice }, () => rolar(10) - 1);
      const vals = dez.map((d) => (d === 0 && u === 0 ? 100 : d * 10 + u)), rolado = Math.min(...vals);
      const grau = rolado === 1 ? 'sucesso_critico' : rolado <= corpo.difficulty / 5 ? 'extremo' : rolado <= corpo.difficulty / 2 ? 'dificil' : rolado <= corpo.difficulty ? 'normal' : rolado >= 96 ? 'desastre' : 'falha';
      return ok({ ...base, expression: '1d100', total: rolado, detail: { terms: [{ expression: '1d100', sign: 1, rolls: vals, kept: [rolado], value: rolado }], resultado: { modo: 'd100', alvo: corpo.difficulty, grau } } });
    }
    const { termos, erro } = ler(corpo.expression);
    if (erro) return falha(Object.assign(new Error(erro), { campo: true }));
    let total = 0;
    const terms = termos.map((t) => {
      if (!t.lados) { total += t.sinal * t.k; return { expression: `${t.sinal < 0 ? '-' : '+'}${t.k}`, sign: t.sinal, rolls: [], kept: [], value: t.k }; }
      const rolls = Array.from({ length: t.n }, () => rolar(t.lados));
      const kept = t.keep ? [...rolls].sort((a, b) => (t.keep === 'kh' ? b - a : a - b)).slice(0, t.kn) : [];
      const value = (kept.length ? kept : rolls).reduce((a, b) => a + b, 0);
      total += t.sinal * value;
      return { expression: `${t.n}d${t.lados}${t.keep ? t.keep + t.kn : ''}`, sign: t.sinal, rolls, kept, value };
    });
    const res = corpo.difficulty ? { modo: 'd20', alvo: corpo.difficulty, grau: total >= corpo.difficulty ? 'sucesso' : 'falha', natural: terms[0].kept[0] ?? terms[0].rolls[0] } : undefined;
    ok({ ...base, expression: corpo.expression.replace(/\s/g, ''), total, detail: { terms, ...(res && { resultado: res }) } });
  }, espera));
}

// ---------- Dos termos e do resultado para dados 3D ----------
/** Um d100 são dois d10 (dezenas e unidades). Valores null = ainda na mão. */
function dadosDoTermo(lados, valores, cor, fora = []) {
  if (lados === 100) return valores.flatMap((v, i) => [
    { tipo: 'd10', variante: 'dezenas', cor, valor: v, descartado: fora[i] }, { tipo: 'd10', variante: 'unidades', cor, valor: v, descartado: fora[i] }]);
  if (![4, 6, 8, 10, 12, 20].includes(lados)) return []; // d2 e d3 só em texto
  return valores.map((v, i) => ({ tipo: `d${lados}`, variante: 'normal', cor, valor: v, descartado: fora[i] }));
}
function descartados(t) {
  if (!t.kept.length || t.kept.length === t.rolls.length) return t.rolls.map(() => false);
  const fica = [...t.kept];
  return t.rolls.map((v) => { const k = fica.indexOf(v); if (k < 0) return true; fica.splice(k, 1); return false; });
}
function dadosDoRoll(roll) {
  const modo = roll.detail.resultado?.modo, out = [];
  for (const t of roll.detail.terms ?? []) {
    const m = /(\d*)d(\d+)/.exec(t.expression);
    if (!m || !t.rolls.length) continue;
    const lados = +m[2], cor = /fome/.test(t.expression) ? 'fome' : 'osso', fora = descartados(t);
    if (lados === 100 && modo === 'd100') {
      // Call of Cthulhu: um d10 de unidades e um de dezenas por cada valor (bónus/penalização).
      out.push({ tipo: 'd10', variante: 'unidades', cor, valor: t.kept[0] % 10, descartado: false });
      t.rolls.forEach((v, i) => out.push({ tipo: 'd10', variante: 'dezenas', cor, valor: v, descartado: fora[i] }));
    } else out.push(...dadosDoTermo(lados, t.rolls, cor, fora));
  }
  // Ordem estável para a mesa: fome no fim, como na mão.
  return out.sort((a, b) => (a.cor === 'fome') - (b.cor === 'fome'));
}
function planoDaMao() {
  if (ctx?.modo === 'pool') return [...Array(ctx.n - ctx.hunger)].map(() => ({ tipo: 'd10', variante: 'normal', cor: 'osso' })).concat([...Array(ctx.hunger)].map(() => ({ tipo: 'd10', variante: 'normal', cor: 'fome' })));
  if (ctx?.modo === 'd100') return [{ tipo: 'd10', variante: 'unidades', cor: 'osso' }, ...[...Array(1 + ctx.bonusDice)].map(() => ({ tipo: 'd10', variante: 'dezenas', cor: 'osso' }))];
  const { termos, erro } = ler(expr.value);
  if (erro) return null;
  return termos.filter((t) => t.lados).flatMap((t) => dadosDoTermo(t.lados, Array(t.n).fill(null), 'osso'));
}
const quantos = (lados) => ler(expr.value).termos.filter((t) => t.lados === lados && t.sinal > 0 && !t.keep).reduce((a, t) => a + t.n, 0);

// ---------- Cenários: testes que chegam da ficha ----------
const CENARIOS = {
  dnd: { titulo: 'Teste da ficha · Elaine · Furtividade, com vantagem', expressao: '2d20kh1+5', corpo: { label: 'Furtividade', expression: '2d20kh1+5', difficulty: 15 }, resumo: 'contra CD 15' },
  vampiro: { titulo: 'Teste da ficha · Lucien · Atuação, Fome 2', modo: 'pool', n: 5, hunger: 2, corpo: { label: 'Atuação', mode: 'pool', n: 5, hunger: 2, difficulty: 3 }, resumo: '5 dados, 2 de Fome · dificuldade 3' },
  coc: { titulo: 'Teste da ficha · Harvey · Biblioteca 55, 1 dado de bónus', modo: 'd100', bonusDice: 1, corpo: { label: 'Biblioteca', mode: 'd100', bonusDice: 1, difficulty: 55 }, resumo: 'd100 com 1 dado de bónus · alvo 55' },
};
let ctx = CENARIOS[P.get('cenario')] ?? null;

// ---------- Estado e DOM ----------
const expr = $('#expr'), placa = $('#placa'), feltro = $('#feltro'), lido = $('#lido');
let mesa = null, modo2d = false, estado = 'vazio', ultimo = null, erro = null, pedido = null;
expr.value = ctx ? (ctx.expressao ?? '') : (P.get('expr') ?? '1d20');

const historico = [
  { total: 19, label: 'Furtividade', expression: '2d20kh1+10', det: '2d20 [9, 4] fica 9 · +10', t: 'há 3 min' },
  { total: 2, label: 'Atuação', expression: '5d10', det: '3d10 [9, 6, 2] · Fome [1, 7]', t: 'há 12 min' },
  { total: 11, label: null, expression: '2d8+2', det: '2d8 [6, 3] · +2', t: 'há 1 h' },
  { total: 17, label: 'Iniciativa', expression: '1d20+3', det: '1d20 [14] · +3', t: 'ontem' },
];
const formulas = [
  { name: 'Decadência', versions: { Normal: '2d8+2', Discente: '3d8+3', Verdadeiro: '8d8+8' } },
  { name: 'Espada longa', versions: { Ataque: '1d20+5', Dano: '1d8+3', 'Duas mãos': '1d10+3' } },
  { name: 'Bola de fogo', versions: { 'Nível 3': '8d6', 'Nível 5': '10d6' } },
];

function detalheTexto(roll) {
  return (roll.detail.terms ?? []).map((t) => {
    if (!t.rolls.length) return `${t.sign < 0 ? '−' : '+'}${t.value}`;
    const fica = t.kept.length && t.kept.length !== t.rolls.length ? ` fica ${t.kept.join(', ')}` : '';
    return `${/fome/.test(t.expression) ? 'Fome' : t.expression} [${t.rolls.join(', ')}]${fica}`;
  }).join(' · ');
}
const GRAUS = { sucesso_critico: ['Sucesso crítico', 'marca'], critico: ['Crítico', 'marca'], extremo: ['Sucesso extremo', 'sucesso'], dificil: ['Sucesso difícil', 'sucesso'], normal: ['Sucesso normal', 'sucesso'], sucesso: ['Sucesso', 'sucesso'], falha: ['Falha', 'sec'], desastre: ['Desastre', 'perigo'], critico_confuso: ['Crítico confuso', 'aviso'], falha_bestial: ['Falha bestial', 'perigo'] };

function pintarPlaca(entra = false) {
  placa.classList.toggle('entra', entra && !reduzirMovimento());
  if (erro) {
    placa.innerHTML = `<div class="info"><p class="grau perigo">Não foi lançado</p><p class="expr">${erro} Os dados voltaram para a mão.</p></div><button class="btn contorno" style="width:auto" type="button" id="de-novo">Tentar outra vez</button>`;
    $('#de-novo').onclick = () => { erro = null; lancar(); };
    return;
  }
  if (estado === 'resultado' && ultimo) {
    const r = ultimo.detail.resultado, g = GRAUS[r?.grau], pool = r?.modo === 'pool';
    const chips = (ultimo.detail.terms ?? []).flatMap((t) => {
      if (!t.rolls.length) return [`<span class="dd k">${t.sign < 0 ? '−' : '+'}${t.value}</span>`];
      const fora = descartados(t), fome = /fome/.test(t.expression);
      return t.rolls.map((v, i) => `<span class="dd${fome ? ' fome' : ''}${fora[i] ? ' fora' : ''}${pool && v === 10 ? ' dez' : ''}" title="${t.expression}">${v}</span>`);
    }).join('');
    const sufixo = pool ? (ultimo.total === 1 ? ' sucesso' : ' sucessos') : '';
    const alvo = r?.alvo !== undefined ? (r.modo === 'd100' ? ` · alvo ${r.alvo}` : pool ? ` · precisavas de ${r.alvo}` : ` · CD ${r.alvo}`) : '';
    placa.innerHTML = `<span class="total">${ultimo.total}</span><div class="info">
      ${g ? `<p class="grau ${g[1]}">${g[0]} <span class="expr alvo">${pool ? `· ${ultimo.total}${sufixo}` : ''}${alvo}</span></p>` : ''}
      <p class="${g ? 'expr' : 'mao-res'}">${ultimo.label ? ultimo.label + ' · ' : ''}${bonito(ultimo.expression)}${pool && r.fome?.length ? `, ${r.fome.length} de Fome` : ''}</p>
      <div class="dds">${chips}</div>${ultimo.foraDaMesa ? `<p class="expr">+${ultimo.foraDaMesa} dados só no resultado</p>` : ''}</div>`;
    return;
  }
  const plano = planoDaMao();
  if (!plano?.length) {
    placa.innerHTML = `<p class="vazio">Escolhe os dados em baixo. Depois toca na mesa para lançar, ou agarra-os e atira.</p>`;
    return;
  }
  const texto = ctx ? ctx.resumo : bonito(escrever(ler(expr.value).termos));
  const dica = estado === 'agarrado' ? 'Solta para atirar: quanto mais rápido o gesto, mais longe vão' : estado === 'a-espera' ? 'A lançar…' : estado === 'a-rolar' ? 'A rolar…' : 'Toca na mesa para lançar · arrasta e solta para atirar';
  placa.innerHTML = `<div class="info"><span class="rotulo">Na mão</span><p class="mao">${texto}</p><p class="dica">${dica}</p></div>`;
}

function pintarPrateleira() {
  const n = (l) => (ctx ? 0 : quantos(l));
  $('#prateleira').innerHTML = LADOS.map((l) => `<button class="dado-btn" type="button" data-l="${l}" ${ctx ? 'disabled' : ''} aria-label="Juntar um d${l}${n(l) ? `, ${n(l)} na mão` : ''}"><svg aria-hidden="true"><use href="#g-d${l}"/></svg><span>d${l}</span><b>${n(l) || ''}</b></button>`).join('');
  const { termos } = ler(expr.value), mod = termos.filter((t) => !t.lados).reduce((a, t) => a + t.sinal * t.k, 0);
  $('#mod').textContent = mod >= 0 ? `+${mod}` : `−${-mod}`;
  for (const b of ['#mod-menos', '#mod-mais', '#guardar']) $(b).disabled = !!ctx;
  $('#lancar').disabled = !(planoDaMao()?.length) || ['agarrado', 'a-espera', 'a-rolar'].includes(estado);
  $('#lancar').textContent = 'Lançar';
  expr.readOnly = !!ctx;
  if (ctx) expr.placeholder = 'Definido pela ficha';
}

function mudouExpressao() {
  const { erro: e } = ler(expr.value);
  $('#erro-expr').textContent = expr.value.trim() && e ? e : '';
  expr.setAttribute('aria-invalid', e && expr.value.trim() ? 'true' : 'false');
  erro = null;
  const plano = planoDaMao();
  if (plano) { if (mesa) mesa.definirMao(plano); else if (modo2d) desenhar2d(plano); }
  if (estado === 'resultado') estado = plano?.length ? 'mao' : 'vazio';
  if (modo2d) estado = plano?.length ? 'mao' : 'vazio';
  pintarPrateleira(); pintarPlaca();
}

function juntar(lados, delta) {
  const { termos } = ler(expr.value);
  const t = termos.find((t) => t.lados === lados && t.sinal > 0 && !t.keep);
  if (t) { t.n += delta; if (t.n <= 0) termos.splice(termos.indexOf(t), 1); }
  else if (delta > 0) { const i = termos.findIndex((t) => !t.lados); termos.splice(i < 0 ? termos.length : i, 0, { sinal: 1, n: 1, lados }); }
  expr.value = escrever(termos); mudouExpressao();
}
function modificar(delta) {
  const { termos } = ler(expr.value);
  const mod = termos.filter((t) => !t.lados).reduce((a, t) => a + t.sinal * t.k, 0) + delta;
  const dados = termos.filter((t) => t.lados);
  if (mod) dados.push({ sinal: mod < 0 ? -1 : 1, k: Math.abs(mod) });
  expr.value = escrever(dados); mudouExpressao();
}

/** Pedido ao servidor: chamado quando os dados são agarrados (agarrar já é lançar). */
function pedir() {
  const corpo = ctx ? ctx.corpo : { expression: expr.value.replace(/\s/g, '') };
  erro = null;
  pedido = servidor(corpo).then((roll) => {
    ultimo = roll;
    const dados = dadosDoRoll(roll);
    roll.foraDaMesa = Math.max(0, dados.length - limite);
    return dados;
  }, (e) => { throw e; });
  return pedido;
}

function assentou() {
  estado = 'resultado';
  pintarPlaca(true); pintarPrateleira();
  const r = ultimo.detail.resultado, g = GRAUS[r?.grau];
  lido.textContent = `${r?.modo === 'pool' ? `${ultimo.total} sucessos` : `Saiu ${ultimo.total}`}${g ? `, ${g[0]}` : ''}. ${detalheTexto(ultimo)}.`;
  historico.unshift({ total: ultimo.total, label: ultimo.label, expression: ultimo.expression, det: detalheTexto(ultimo), t: 'agora', novo: true });
  pintarHistorico();
}
function falhou(e) {
  if (e?.campo) { $('#erro-expr').textContent = e.message; erro = null; } else erro = e?.message ?? 'Não foi possível lançar.';
  lido.textContent = erro ?? e.message;
  estado = planoDaMao()?.length ? 'mao' : 'vazio';
  pintarPlaca(); pintarPrateleira();
}

// ---------- Sem WebGL: mesa 2D ----------
function desenhar2d(lista, comValores) {
  let el = feltro.querySelector('.plano2d');
  if (!el) { el = document.createElement('div'); el.className = 'plano2d'; feltro.appendChild(el); }
  el.innerHTML = lista.map((d) => {
    const lados = d.variante === 'normal' ? d.tipo.slice(1) : '100';
    const v = comValores ? (d.variante === 'dezenas' ? `${Math.floor((d.valor % 100) / 10)}0` : d.variante === 'unidades' ? `${d.valor % 10}` : d.valor) : '';
    return `<span class="g${d.cor === 'fome' ? ' fome' : ''}${d.descartado ? ' fora' : ''}"><svg><use href="#g-${d.tipo}"/></svg><b>${v}</b></span>`;
  }).join('');
}
async function lancar2d() {
  if (!planoDaMao()?.length) return;
  estado = 'a-espera'; pintarPlaca(); pintarPrateleira();
  try { const dados = await pedir(); desenhar2d(dados, true); assentou(); } catch (e) { falhou(e); }
}

// ---------- Ligações ----------
const limite = matchMedia('(max-width: 599px)').matches ? 12 : 20;
function lancar() { if (mesa) mesa.lancar(); else if (modo2d) lancar2d(); }
$('#prateleira').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b && !b.dataset.longo) juntar(+b.dataset.l, 1); delete b?.dataset.longo; });
$('#prateleira').addEventListener('contextmenu', (e) => { const b = e.target.closest('[data-l]'); if (b) { e.preventDefault(); juntar(+b.dataset.l, -1); } });
let toqueLongo;
$('#prateleira').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-l]'); if (!b || e.pointerType === 'mouse') return; toqueLongo = setTimeout(() => { b.dataset.longo = '1'; juntar(+b.dataset.l, -1); }, 500); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('#prateleira').addEventListener(ev, () => clearTimeout(toqueLongo));
$('#mod-menos').onclick = () => modificar(-1);
$('#mod-mais').onclick = () => modificar(1);
expr.addEventListener('input', mudouExpressao);
expr.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lancar(); } });
$('#lancar').onclick = lancar;
$('#limpar').onclick = () => { if (ctx) return; expr.value = ''; mesa?.limpar(); ultimo = null; estado = 'vazio'; mudouExpressao(); };
feltro.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lancar(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.activeElement?.tagName !== 'INPUT') $('#limpar').click(); });
$('#sair-contexto').onclick = () => { location.search = ''; };

// Lateral (no telemóvel é uma folha que sobe)
const lateral = $('#lateral'), veuL = $('#veu-lateral');
const abrirLateral = (s) => { lateral.classList.toggle('aberta', s); veuL.classList.toggle('aberto', s); $('.abrir-lateral').setAttribute('aria-expanded', s); };
$('.abrir-lateral').onclick = () => abrirLateral(true);
veuL.onclick = $('#fechar-lateral').onclick = () => abrirLateral(false);
const aba = (qual) => {
  $('#tab-hist').setAttribute('aria-selected', qual === 'hist'); $('#tab-form').setAttribute('aria-selected', qual === 'form');
  $('#lista-hist').hidden = qual !== 'hist'; $('#lista-form').hidden = qual !== 'form';
};
$('#tab-hist').onclick = () => aba('hist'); $('#tab-form').onclick = () => aba('form');
if (P.get('aba') === 'formulas') aba('form');
if (P.get('lateral') === '1') abrirLateral(true);

function pintarHistorico() {
  const el = $('#lista-hist');
  el.innerHTML = historico.length ? `<p class="grupo">Hoje</p>` + historico.map((h, i) => `<button class="hist${h.novo ? ' novo' : ''}" type="button" data-i="${i}" aria-label="${h.label ?? h.expression}: ${h.total}. Pôr na mão outra vez">
    <span class="n">${h.total}</span><span class="t"><b>${h.label ?? bonito(h.expression)}</b><small>${h.label ? bonito(h.expression) + ' · ' : ''}${h.det}</small></span><time>${h.t}</time></button>`).join('')
    : `<p class="vazio-lista">Ainda não lançaste nenhum dado.</p>`;
  historico.forEach((h) => delete h.novo);
}
$('#lista-hist').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b || ctx) return; expr.value = historico[+b.dataset.i].expression.replace(/\+/g, ' + '); mudouExpressao(); abrirLateral(false); });
function pintarFormulas() {
  $('#lista-form').innerHTML = formulas.length ? formulas.map((f) => `<div class="form"><p class="nome-s">${f.name}</p><div class="vers">${Object.entries(f.versions).map(([v, e]) => `<button class="chip" type="button" data-e="${e}" aria-label="${f.name}, ${v}: ${e}. Pôr na mão">${v}<small>${e}</small></button>`).join('')}</div></div>`).join('')
    : `<p class="vazio-lista">Guarda um lançamento com o marcador ao lado de Lançar.</p>`;
}
$('#lista-form').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (!b || ctx) return; expr.value = b.dataset.e; mudouExpressao(); abrirLateral(false); });
$('#guardar').onclick = () => { if (!ler(expr.value).termos.length || ler(expr.value).erro) return; $('#guardar-expr').textContent = bonito(expr.value); $('#veu-guardar').classList.add('aberto'); $('#guardar-nome').focus(); };
$('#fechar-guardar').onclick = () => $('#veu-guardar').classList.remove('aberto');
$('#form-guardar').onsubmit = (e) => { e.preventDefault(); formulas.unshift({ name: $('#guardar-nome').value, versions: { Normal: expr.value.replace(/\s/g, '') } }); $('#veu-guardar').classList.remove('aberto'); pintarFormulas(); aba('form'); abrirLateral(window.innerWidth < 600); };

// Botões do protótipo
const marcar = () => { $('#p-rm').classList.toggle('on', reduzir.forcado); $('#p-falhar').classList.toggle('on', sim.falhar); };
$('#p-rm').onclick = () => { reduzir.forcado = !reduzir.forcado; marcar(); };
$('#p-falhar').onclick = () => { sim.falhar = !sim.falhar; marcar(); };
$('#p-tema').onclick = () => { const r = document.documentElement; r.dataset.tema = r.dataset.tema === 'claro' ? 'escuro' : 'claro'; location.search = new URLSearchParams({ ...Object.fromEntries(P), tema: r.dataset.tema }); };
marcar();

if (ctx) { $('#contexto').hidden = false; $('#contexto-txt').textContent = ctx.titulo; }
pintarHistorico(); pintarFormulas();
mudouExpressao(); // a interface aparece já; a mesa 3D junta-se quando carregar

// ---------- Arranque da mesa 3D ----------
const css = getComputedStyle(document.documentElement);
const v = (n) => css.getPropertyValue(n).trim();
const cores = {
  luz: v('--mesa-luz'), sombra: v('--mesa-sombra'),
  dado: { osso: { corpo: v('--dado-osso-corpo'), tinta: v('--dado-osso-tinta'), friso: v('--dado-osso-friso') }, fome: { corpo: v('--dado-fome-corpo'), tinta: v('--dado-fome-tinta'), friso: v('--dado-fome-friso') } },
};
const temWebGL = P.get('webgl') !== '0' && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
try {
  if (!temWebGL) throw new Error('sem WebGL');
  const { criarMesa } = await import('./mesa3d.js');
  mesa = await criarMesa(feltro, {
    cores, limite, compacto: limite === 12, reduzirMovimento,
    aoAgarrar: pedir,
    aoAssentar: assentou,
    aoErro: falhou,
    aoEstado: (e) => { feltro.dataset.estado = e; if (e === 'agarrado' || e === 'a-espera' || e === 'a-rolar') { estado = e; pintarPlaca(); pintarPrateleira(); } else if (e === 'mao' || e === 'vazio') { if (estado !== 'resultado' || e === 'vazio') estado = e; pintarPrateleira(); pintarPlaca(); } },
  });
  window.mesa = mesa;
} catch (e) {
  console.warn('Mesa 2D:', e);
  modo2d = true;
}
mudouExpressao();
feltro.setAttribute('aria-label', 'Mesa: Enter para lançar os dados que tens na mão');
if (P.get('auto')) setTimeout(lancar, +P.get('auto') > 1 ? +P.get('auto') : 700);
