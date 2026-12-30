#!/usr/bin/env node
// Cria uma conta de demonstração com dados já preenchidos, através da API (gateway).
//
//   node infra/scripts/seed-demo.mjs            # cria, ou avisa se já existir
//   node infra/scripts/seed-demo.mjs --reset    # apaga as contas demo e cria de novo
//   API_URL=http://localhost:8080 node infra/scripts/seed-demo.mjs
//
// Sem API_URL, usa o porto de EXPO_PUBLIC_API_URL em apps/mobile/.env (o backend que a app usa)
// em localhost; se não houver, http://localhost:8080.
//
// Contas criadas (password igual para as duas):
//   demo@alethea.pt    · @demo          · a conta para entrar na app
//   mestre@alethea.pt  · @mestre.demo   · mestre de uma campanha onde a demo é jogadora

import { readFileSync } from 'node:fs';

function apiPorOmissao() {
  try {
    const env = readFileSync(new URL('../../apps/mobile/.env', import.meta.url), 'utf8');
    const url = env.match(/^EXPO_PUBLIC_API_URL=(.+)$/m)?.[1]?.trim();
    if (url) return `http://localhost:${new URL(url).port || 80}`;
  } catch {
    // sem .env da app: usa o porto do docker-compose
  }
  return 'http://localhost:8080';
}

const API = (process.env.API_URL ?? apiPorOmissao()).replace(/\/$/, '');
const PASSWORD = process.env.DEMO_PASSWORD ?? 'alethea123';
const RESET = process.argv.includes('--reset');

const DEMO = { username: 'demo', email: 'demo@alethea.pt', displayName: 'Demo', avatar: 'alethea://retratos/chiaki', bio: 'Jogadora às sextas, mestre ao domingo.' };
const MESTRE = { username: 'mestre.demo', email: 'mestre@alethea.pt', displayName: 'Mestre Demo', avatar: 'alethea://retratos/cavaleiro-veterano', bio: 'Conta histórias de piratas.' };

async function api(method, path, { token, body } = {}) {
  const res = await fetch(`${API}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`${method} ${path} → ${res.status} ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${method} ${path} não devolveu JSON. ${API} é mesmo o gateway da Alethea?`);
  }
}

async function login(email) {
  try {
    const r = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
    return r.accessToken;
  } catch (e) {
    if (e.status === 401 || e.status === 404) return null;
    throw e;
  }
}

async function criarConta(u) {
  const r = await api('POST', '/auth/register', {
    body: { username: u.username, email: u.email, password: PASSWORD },
  });
  await api('PATCH', '/users/me', {
    token: r.accessToken,
    body: {
      displayName: u.displayName,
      preferences: { idioma: 'pt-PT', tema: 'escuro', sistemas: ['Ordem Paranormal', 'D&D 5e'], avatar: u.avatar, bio: u.bio },
    },
  });
  return r.accessToken;
}

// Datas relativas a hoje, para as sessões estarem sempre no futuro (ou no passado recente).
const emDias = (d, hora = 21) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(hora, 0, 0, 0);
  return t.toISOString();
};

async function personagem(token, ficha, { pericias = [], rituais = [], armas = [] } = {}) {
  const p = await api('POST', '/characters', { token, body: ficha });
  for (const s of pericias) await api('POST', `/characters/${p.id}/skills`, { token, body: s });
  for (const r of rituais) await api('POST', `/characters/${p.id}/rituals`, { token, body: r });
  for (const a of armas) await api('POST', `/characters/${p.id}/weapons`, { token, body: a });
  return p;
}

async function main() {
  const saude = await fetch(`${API}/health`)
    .then((r) => r.json())
    .catch(() => null);
  if (saude?.service !== 'gateway') {
    throw new Error(`O gateway da Alethea não responde em ${API}. Corre "npm run dev:backend" ou define API_URL.`);
  }

  for (const u of [DEMO, MESTRE]) {
    const token = await login(u.email);
    if (!token) continue;
    if (!RESET) {
      console.log(`A conta ${u.email} já existe. Usa --reset para a apagar e criar de novo.`);
      return;
    }
    await api('DELETE', '/users/me', { token });
    console.log(`Apagada ${u.email}`);
  }
  // Os outros serviços limpam os dados da conta ao receber utilizador.eliminado.
  if (RESET) await new Promise((r) => setTimeout(r, 1500));

  const demo = await criarConta(DEMO);
  const mestre = await criarConta(MESTRE);

  // 1. Campanha em que a demo é mestre
  const veu = await api('POST', '/campaigns', {
    token: demo,
    body: {
      name: 'A Ordem do Véu',
      coverUrl: 'alethea://capas/mansao-assombrada',
      system: 'Ordem Paranormal',
      description: 'Agentes da Ordem investigam desaparecimentos numa vila do interior. O Outro Lado está mais perto do que parece.',
      houseRules: [
        { texto: 'Crítico com dano máximo', ativa: true },
        { texto: 'Rolagens do mestre escondidas', ativa: true },
        { texto: 'Sanidade recupera só em descanso longo', ativa: false },
      ],
    },
  });
  await api('PATCH', `/campaigns/${veu.id}`, { token: demo, body: { status: 'ativa' } });

  // 2. Campanha em que a demo é jogadora (entra com o código)
  const costa = await api('POST', '/campaigns', {
    token: mestre,
    body: {
      name: 'Marés da Costa Negra',
      coverUrl: 'alethea://capas/farol-maldito',
      system: 'D&D 5e',
      description: 'Piratas, contrabando e uma maldição antiga ao largo da costa.',
      houseRules: [{ texto: 'Poções bebidas como ação bónus', ativa: true }],
    },
  });
  await api('POST', '/campaigns/join', { token: demo, body: { code: costa.joinCode } });

  // 3. Convite pendente para a demo (gera uma notificação)
  const cinzas = await api('POST', '/campaigns', {
    token: mestre,
    body: { name: 'Reino das Cinzas', system: 'Tormenta20', coverUrl: 'alethea://capas/chaos-rpg', description: 'One-shot de fantasia sombria.' },
  });
  await api('POST', `/campaigns/${cinzas.id}/invites`, { token: mestre, body: { username: DEMO.username } });

  // Sessões
  const s1 = await api('POST', `/campaigns/${veu.id}/sessions`, {
    token: demo, body: { title: 'Sessão 1 · O chamado', scheduledAt: emDias(-7) },
  });
  await api('POST', `/campaigns/${veu.id}/sessions`, {
    token: demo, body: { title: 'Sessão 2 · A capela fechada', scheduledAt: emDias(3) },
  });
  await api('POST', `/campaigns/${veu.id}/sessions`, {
    token: demo, body: { title: 'Sessão 3 · Sob a vila', scheduledAt: emDias(10) },
  });
  await api('PUT', `/sessions/${s1.id}/attendance`, { token: demo, body: { status: 'presente' } });
  await api('PATCH', `/sessions/${s1.id}`, {
    token: demo, body: { resumo: 'O grupo chegou a Santo Berço ao cair da noite. A capela está fechada há semanas e ninguém na vila quer dizer porquê. Ficou por descobrir quem deixou o símbolo na porta.' },
  });
  await api('POST', `/campaigns/${veu.id}/diario`, { token: demo, body: { tipo: 'npc', nome: 'Padre Anselmo', descricao: 'Guarda a chave da capela e evita falar dela.' } });
  await api('POST', `/campaigns/${veu.id}/diario`, { token: demo, body: { tipo: 'npc', nome: 'A mulher do véu', descricao: 'Aparece no sonho de quem dorme na estalagem.', visivel: false } });
  await api('POST', `/campaigns/${veu.id}/diario`, { token: demo, body: { tipo: 'local', nome: 'Capela de Santo Berço', descricao: 'Fechada por fora, com um símbolo riscado na porta.' } });
  const c1 = await api('POST', `/campaigns/${costa.id}/sessions`, {
    token: mestre, body: { title: 'Sessão 4 · Abordagem ao Albatroz', scheduledAt: emDias(5, 20) },
  });
  await api('PUT', `/sessions/${c1.id}/attendance`, { token: demo, body: { status: 'presente' } });

  // Personagens
  const vex = await personagem(
    demo,
    {
      name: 'Vex',
      avatarUrl: 'alethea://retratos/ocultista',
      system: 'Ordem Paranormal',
      campaignId: veu.id,
      origin: 'Investigador',
      class: 'Ocultista',
      level: 5,
      attributes: { AGI: 2, FOR: 1, INT: 3, PRE: 3, VIG: 1 },
      resources: { pv: { atual: 14, maximo: 18 }, pe: { atual: 9, maximo: 12 }, san: { atual: 17, maximo: 20 } },
      descricao: 'Ocultista de óculos redondos, sempre com o caderno das pistas.',
      historia: 'Perdeu o irmão para o Outro Lado em Santo Berço. Ainda não contou à equipa.',
    },
    {
      pericias: [
        { nome: 'Percepção', atributo: 'PRE', treino: 5, outro: 0 },
        { nome: 'Ocultismo', atributo: 'INT', treino: 10, outro: 0 },
        { nome: 'Investigação', atributo: 'INT', treino: 5, outro: 0 },
        { nome: 'Vontade', atributo: 'PRE', treino: 5, outro: 2 },
        { nome: 'Furtividade', atributo: 'AGI', treino: 0, outro: 0 },
      ],
      rituais: [
        { nome: 'Decadência', circulo: 1, custo: '1 PE', formulas: { Normal: '2d8+2', Discente: '3d8+3', Verdadeiro: '8d8+8' } },
        { nome: 'Amaldiçoar Arma', circulo: 1, custo: '1 PE', formulas: { Normal: '1d6', Discente: '2d6', Verdadeiro: '4d6' } },
        { nome: 'Eco Espiral', circulo: 2, custo: '3 PE', formulas: { Normal: '3d6', Discente: '5d6', Verdadeiro: '8d6' } },
      ],
      armas: [
        { nome: 'Revólver', dano: '2d6', critico: '19/x3', alcance: 'Curto', tipo: 'Fogo' },
        { nome: 'Faca', dano: '1d4', critico: '19/x2', alcance: 'Corpo a corpo', tipo: 'Corte' },
      ],
    },
  );

  await personagem(
    demo,
    {
      name: 'Maren Salgado',
      avatarUrl: 'alethea://retratos/pirata',
      system: 'D&D 5e',
      campaignId: costa.id,
      origin: 'Marinheira',
      class: 'Ladina',
      level: 3,
      attributes: { FOR: 10, DES: 16, CON: 12, INT: 13, SAB: 11, CAR: 14 },
      resources: { pv: { atual: 21, maximo: 21 } },
    },
    {
      pericias: [
        // D&D: o bónus é só a proficiência (+2 ao nível 3; Furtividade com especialização, +4); o modificador vem do atributo.
        { nome: 'Acrobacia', atributo: 'DES', bonus: 2, treinada: true },
        { nome: 'Furtividade', atributo: 'DES', bonus: 4, treinada: true },
        { nome: 'Enganação', atributo: 'CAR', bonus: 2, treinada: true },
      ],
      armas: [
        { nome: 'Florete', dano: '1d8+3', critico: '20/x2', alcance: 'Corpo a corpo', tipo: 'Perfurante' },
        { nome: 'Besta de mão', dano: '1d6+3', critico: '20/x2', alcance: '9 m', tipo: 'Perfurante' },
      ],
    },
  );

  // Personagem sem campanha
  await personagem(demo, {
    name: 'Irmã Ondina',
    avatarUrl: 'alethea://retratos/druida-ancia',
    system: 'Ordem Paranormal',
    origin: 'Religiosa',
    class: 'Especialista',
    level: 1,
    attributes: { AGI: 1, FOR: 1, INT: 2, PRE: 2, VIG: 1 },
    resources: { pv: { atual: 16, maximo: 16 }, pe: { atual: 3, maximo: 3 }, san: { atual: 16, maximo: 16 } },
  });

  // Notas
  const notas = [
    { title: 'Pistas da sessão 1', body: 'O símbolo no altar repete-se no diário do padre e na porta da cave.', campaignId: veu.id, sessionId: s1.id },
    { title: 'NPCs da vila', body: 'Dona Celeste (taberna) sabe mais do que diz. O guarda Rui evita falar da capela.', campaignId: veu.id },
    { title: 'Dívidas a bordo', body: 'Devemos 40 peças de ouro ao intendente. O capitão não pode saber.', campaignId: costa.id },
    { title: 'Ideias soltas', body: 'Experimentar uma personagem de Tormenta20 para o one-shot.' },
  ];
  for (const n of notas) await api('POST', '/notes', { token: demo, body: n });

  // Lançamentos e fórmulas
  await api('POST', '/dice/rolls', { token: demo, body: { characterId: vex.id, attribute: 'PRE', skill: 'Percepção', campaignId: veu.id } });
  await api('POST', '/dice/rolls', { token: demo, body: { expression: '2d8+2', label: 'Decadência · Normal', campaignId: veu.id } });
  await api('POST', '/dice/rolls', { token: demo, body: { expression: '1d20+5', label: 'Iniciativa' } });
  await api('POST', '/dice/rolls', { token: demo, body: { expression: '4d6kh3', label: 'Atributo' } });
  await api('POST', '/dice/formulas', { token: demo, body: { name: 'Decadência', versions: { Normal: '2d8+2', Discente: '3d8+3', Verdadeiro: '8d8+8' } } });
  await api('POST', '/dice/formulas', { token: demo, body: { name: 'Ataque furtivo', versions: { Normal: '1d8+3+2d6' } } });

  console.log(`
Conta de demonstração pronta em ${API}
  Email:    ${DEMO.email}
  Password: ${PASSWORD}
  (segunda conta: ${MESTRE.email}, mesma password)

  2 campanhas (mestre em "${veu.name}", jogadora em "${costa.name}") + 1 convite pendente
  3 personagens, 4 sessões, 4 notas, 4 lançamentos, 2 fórmulas`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
