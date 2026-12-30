import type { Sistema } from './tipos';

export type Termo = { nome: string; sigla?: string; descricao: string };
export type GrupoTermos = { titulo: string; termos: Termo[] };

/** Palavras que aparecem em qualquer mesa, para quem nunca jogou. */
const GERAIS: Termo[] = [
  { nome: 'Mestre', descricao: 'Quem conta a história, faz de todas as outras personagens e decide quando é preciso lançar dados.' },
  { nome: 'Ficha', descricao: 'Tudo sobre a tua personagem: atributos, perícias, recursos e o que ela traz consigo.' },
  { nome: 'Campanha', descricao: 'Uma história jogada ao longo de várias sessões, com o mesmo grupo.' },
  { nome: 'Sessão zero', descricao: 'A conversa antes de começar: tom da história, limites de cada um e com que frequência se joga.' },
  { nome: 'Atributo', descricao: 'Uma capacidade base da personagem, como a força ou a inteligência.' },
  { nome: 'Perícia', descricao: 'Algo que a personagem aprendeu a fazer. Junta-se a um atributo num teste.' },
  { nome: 'Teste', descricao: 'Lançar dados para saber se uma ação arriscada corre bem.' },
  { nome: 'Fórmula de dados', sigla: '2d8+2', descricao: 'Quantos dados, de quantas faces e o que se soma. 2d8+2 são dois dados de oito faces, mais 2.' },
];

/** O que é preciso igualar ou superar num teste, com o nome que cada sistema lhe dá. */
const DIFICULDADE: Partial<Record<Sistema['resolucao']['modo'], Termo>> = {
  d20: { nome: 'Classe de Dificuldade', sigla: 'CD', descricao: 'O número que o total do teste tem de igualar ou superar.' },
  ordem: { nome: 'Dificuldade do teste', sigla: 'DT', descricao: 'O número que o total do teste tem de igualar ou superar.' },
};

/** Glossário de um sistema, a partir do catálogo (já com as mudanças da mesa, se as houver). */
export function termosDoSistema(s: Sistema): GrupoTermos[] {
  const dificuldade = DIFICULDADE[s.resolucao.modo];
  const doSistema: Termo[] = [
    ...(s.resolucao.resumo ? [{ nome: 'Como se faz um teste', descricao: s.resolucao.resumo }] : []),
    ...(dificuldade ? [dificuldade] : []),
    ...s.escolhas.map((e) => ({ nome: e.titulo, descricao: e.ajuda })),
    ...(s.niveis ? [{ nome: 'Progressão', descricao: s.niveis }] : []),
  ];
  return [
    { titulo: 'Para começar', termos: GERAIS },
    { titulo: 'Neste sistema', termos: doSistema },
    { titulo: 'Atributos', termos: s.atributos.map((a) => ({ nome: a.nome, sigla: a.id, descricao: a.descricao })) },
    { titulo: 'Recursos', termos: s.recursos.map((r) => ({ nome: r.nome, descricao: r.descricao })) },
    { titulo: 'Perícias', termos: s.pericias.map((p) => ({ nome: p.nome, sigla: p.atributo || undefined, descricao: p.descricao })) },
  ].map((g) => ({ ...g, termos: g.termos.filter((t) => t.descricao) })).filter((g) => g.termos.length);
}

const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Procura sem contar acentos nem maiúsculas, no nome, na sigla e na explicação. */
export function procurarTermos(grupos: GrupoTermos[], texto: string): GrupoTermos[] {
  const q = simples(texto);
  if (!q) return grupos;
  return grupos
    .map((g) => ({ ...g, termos: g.termos.filter((t) => simples(`${t.nome} ${t.sigla ?? ''} ${t.descricao}`).includes(q)) }))
    .filter((g) => g.termos.length);
}

/** O que quer dizer o alvo de um teste: a perícia, se houver, e o atributo. */
export function explicarTeste(s: Sistema, atributo: string, pericia?: string): string {
  const p = pericia ? s.pericias.find((x) => simples(x.nome) === simples(pericia)) : undefined;
  const a = s.atributos.find((x) => x.id === atributo);
  return [p?.descricao, a ? `${a.nome}: ${a.descricao}` : undefined].filter(Boolean).join(' ');
}
