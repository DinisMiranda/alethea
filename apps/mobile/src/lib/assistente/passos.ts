import { catalogoDe, type Opcao, type Sistema, type SistemaId } from '../sistemas';
import * as dnd from '../sistemas/dnd5e/regras';
import * as ordemR from '../sistemas/ordem/regras';
import * as vtm from '../sistemas/vtm5/regras';

/** Assistente de criação (S4): os passos de cada sistema, o que falta em cada um e a ficha que sai no fim. Sem React. */

export type Rascunho = {
  sistema: SistemaId;
  passo: number;
  nome: string;
  conceito: string;
  retrato: string | null;
  campanha?: string;
  /** Id da escolha (origem, classe, clã…) → id da opção. */
  escolhas: Record<string, string>;
  atributos: Record<string, number>;
  /** D&D: como se geraram os atributos e os aumentos do antecedente. */
  geracao?: dnd.Geracao;
  aumentos?: Record<string, number>;
  /** Perícias escolhidas à mão (Ordem e D&D). */
  pericias: string[];
  /** Ordem, combatente: a escolhida de cada par (Luta/Pontaria, Fortitude/Reflexos). */
  pares?: string[];
  /** Vampiro: modelo e pontos de cada perícia. */
  modelo?: vtm.Modelo;
  pontosPericias?: Record<string, number>;
};

export type IdPasso = 'identidade' | `escolha:${string}` | 'atributos' | 'aumentos' | 'pericias' | 'recursos' | 'resumo';
export type Passo = { id: IdPasso; titulo: string; ajuda: string };

export const SISTEMAS_COM_ASSISTENTE: SistemaId[] = ['ordem', 'dnd5e', 'vtm5'];

const ATRIBUTOS_INICIAIS: Partial<Record<SistemaId, Record<string, number>>> = {
  ordem: { AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 },
  dnd5e: {},
  vtm5: { FOR: 1, DES: 1, VIG: 1, CAR: 1, MAN: 1, AUT: 1, INT: 1, RAC: 1, DET: 1 },
};

export function novoRascunho(sistema: SistemaId, campanha?: string): Rascunho {
  return {
    sistema, passo: 0, nome: '', conceito: '', retrato: null, campanha, escolhas: {}, pericias: [],
    atributos: { ...ATRIBUTOS_INICIAIS[sistema] },
    ...(sistema === 'dnd5e' ? { geracao: 'matriz' as const, aumentos: {} } : {}),
    ...(sistema === 'vtm5' ? { modelo: 'equilibrado' as const, pontosPericias: {} } : {}),
  };
}

const AJUDA_ATRIBUTOS: Partial<Record<SistemaId, string>> = {
  ordem: 'Começam todos em 1 e tens 4 pontos. Podes baixar um para 0 para ganhar mais 1. Máximo 3.',
  dnd5e: 'Usa a matriz (15, 14, 13, 12, 10, 8), compra por pontos (27) ou lança os dados.',
  vtm5: 'Toca no ponto do valor que queres. A régua mostra as fichas que faltam pôr.',
};

// Todas as funções recebem o catálogo a usar (o da campanha, se personalizado); sem ele, o do sistema.
export function passosDe(id: SistemaId, s: Sistema = catalogoDe(id)): Passo[] {
  return [
    { id: 'identidade', titulo: 'Identidade', ajuda: 'Quem é? Um nome, uma ideia numa frase e um retrato.' },
    ...s.escolhas.map((e): Passo => ({ id: `escolha:${e.id}`, titulo: e.titulo, ajuda: e.ajuda })),
    { id: 'atributos', titulo: 'Atributos', ajuda: AJUDA_ATRIBUTOS[id] ?? s.geracao },
    ...(id === 'dnd5e' ? [{ id: 'aumentos' as const, titulo: 'Aumentos', ajuda: 'O antecedente sobe atributos: +2 num e +1 noutro, ou +1 em três.' }] : []),
    {
      id: 'pericias', titulo: 'Perícias',
      ajuda: id === 'vtm5' ? 'Escolhe um modelo e distribui os pontos pelas perícias.' : 'Umas vêm já das escolhas; as outras escolhes tu.',
    },
    { id: 'recursos', titulo: 'Recursos', ajuda: 'Calculados a partir do que escolheste.' },
    { id: 'resumo', titulo: 'Resumo', ajuda: 'Confirma e cria a personagem.' },
  ];
}

/** Lê um rascunho guardado: completa campos que faltem (versões antigas) e recusa o que não for de um sistema com assistente. */
export function normalizarRascunho(v: unknown): Rascunho | null {
  if (!v || typeof v !== 'object') return null;
  const g = v as Partial<Rascunho>;
  if (!g.sistema || !SISTEMAS_COM_ASSISTENTE.includes(g.sistema)) return null;
  const base = novoRascunho(g.sistema);
  const obj = <T,>(x: T | undefined, d: T) => (x && typeof x === 'object' ? x : d);
  return {
    ...base, ...g,
    passo: Number.isInteger(g.passo) ? Math.max(0, g.passo as number) : 0,
    nome: typeof g.nome === 'string' ? g.nome : '',
    conceito: typeof g.conceito === 'string' ? g.conceito : '',
    retrato: typeof g.retrato === 'string' ? g.retrato : null,
    escolhas: obj(g.escolhas, base.escolhas),
    atributos: obj(g.atributos, base.atributos),
    pericias: Array.isArray(g.pericias) ? g.pericias.filter((x) => typeof x === 'string') : [],
    ...(base.aumentos ? { aumentos: obj(g.aumentos, base.aumentos) } : {}),
    ...(base.pontosPericias ? { pontosPericias: obj(g.pontosPericias, base.pontosPericias) } : {}),
  };
}

export const opcaoDe = (s: Sistema, escolha: string, r: Rascunho): Opcao | undefined =>
  s.escolhas.find((e) => e.id === escolha)?.opcoes.find((o) => o.id === r.escolhas[escolha]);

export type PericiasPasso = {
  fixas: { nome: string; de: string }[];
  /** Quantas se escolhem à mão, e de que lista (sem lista = qualquer uma). */
  quantas: number;
  de?: string[];
  /** Pares em que se escolhe uma de duas (combatente de Ordem). */
  pares: [string, string][];
};

/** Que perícias já vêm das escolhas e quantas faltam escolher. */
export function periciasDoPasso(r: Rascunho, s: Sistema = catalogoDe(r.sistema)): PericiasPasso {
  if (r.sistema === 'ordem') {
    const origem = opcaoDe(s, 'origem', r);
    const classe = r.escolhas.classe as ordemR.ClasseOrdem | undefined;
    const daOrigem = origem?.pericias ?? [];
    const daClasse = classe ? ordemR.periciasFixas(classe) : [];
    // Regra do livro: uma perícia que a classe daria e a origem já deu passa a ser uma à escolha.
    const repetidas = daClasse.filter((n) => daOrigem.includes(n)).length;
    const todosPares: [string, string][] = classe === 'combatente' ? [['Luta', 'Pontaria'], ['Fortitude', 'Reflexos']] : [];
    const pares = todosPares.filter(([a, b]) => !daOrigem.includes(a) && !daOrigem.includes(b));
    return {
      fixas: [
        ...daOrigem.map((nome) => ({ nome, de: 'da origem' })),
        ...daClasse.filter((n) => !daOrigem.includes(n)).map((nome) => ({ nome, de: 'da classe' })),
      ],
      quantas: (classe ? ordemR.escolhasLivresDaClasse(classe, r.atributos.INT ?? 0) : 0) + repetidas + (todosPares.length - pares.length),
      pares,
    };
  }
  if (r.sistema === 'dnd5e') {
    const fixas = (opcaoDe(s, 'antecedente', r)?.pericias ?? []).map((nome) => ({ nome, de: 'do antecedente' }));
    const ep = opcaoDe(s, 'classe', r)?.escolherPericias;
    const ja = new Set(fixas.map((f) => f.nome));
    return { fixas, quantas: ep?.quantas ?? 0, de: (ep?.de ?? s.pericias.map((p) => p.nome)).filter((n) => !ja.has(n)), pares: [] };
  }
  return { fixas: [], quantas: 0, pares: [] };
}

const MASCULINOS = new Set(['antecedente', 'cla', 'predador']);

export function problemasDoPasso(r: Rascunho, passo: IdPasso, s: Sistema = catalogoDe(r.sistema)): string[] {
  if (passo === 'identidade') return r.nome.trim() ? [] : ['Dá um nome à personagem.'];
  if (passo.startsWith('escolha:')) {
    const id = passo.slice('escolha:'.length);
    const e = s.escolhas.find((x) => x.id === id);
    return opcaoDe(s, id, r) ? [] : [`Escolhe ${MASCULINOS.has(id) ? 'um' : 'uma'} ${(e?.titulo ?? id).toLowerCase()}.`];
  }
  if (passo === 'atributos') {
    if (r.sistema === 'ordem') return ordemR.problemasAtributos(r.atributos as ordemR.AtributosOrdem);
    if (r.sistema === 'dnd5e') return dnd.problemasAtributos(r.geracao ?? 'matriz', r.atributos);
    if (r.sistema === 'vtm5') return vtm.problemasAtributos(r.atributos);
    return [];
  }
  if (passo === 'aumentos') {
    const antecedente = opcaoDe(s, 'antecedente', r);
    return antecedente ? dnd.problemasAumentos(antecedente, r.aumentos ?? {}, r.atributos) : ['Escolhe primeiro um antecedente.'];
  }
  if (passo === 'pericias') {
    if (r.sistema === 'vtm5') return vtm.problemasPericias(r.modelo ?? 'equilibrado', r.pontosPericias ?? {});
    const p = periciasDoPasso(r, s);
    const erros: string[] = [];
    const falta = p.quantas - r.pericias.length;
    if (falta > 0) erros.push(falta === 1 ? 'Escolhe mais 1 perícia.' : `Escolhe mais ${falta} perícias.`);
    if (falta < 0) erros.push(`Tens ${-falta} ${falta === -1 ? 'perícia' : 'perícias'} a mais.`);
    p.pares.forEach(([a, b]) => { if (!r.pares?.includes(a) && !r.pares?.includes(b)) erros.push(`Escolhe entre ${a} e ${b}.`); });
    return erros;
  }
  return [];
}

export type FichaNova = {
  name: string; system: string; campaignId?: string; avatarUrl?: string; origin?: string; class?: string; level?: number; descricao?: string;
  attributes: Record<string, number>;
  resources: Record<string, { atual: number; maximo: number }>;
  skills: { nome: string; atributo?: string; bonus: number; treinada: boolean }[];
};

const cheio = (n: number) => ({ atual: n, maximo: n });

/** Atributos finais (em D&D, com os aumentos do antecedente). */
export const atributosFinais = (r: Rascunho) => (r.sistema === 'dnd5e' ? dnd.comAumentos(r.atributos, r.aumentos ?? {}) : r.atributos);

/** Recursos iniciais, com a fórmula para mostrar no passo Recursos. */
type RecursoRascunho = { chave: string; valor: { atual: number; maximo: number }; formula: string };

/** Recursos iniciais: os que as regras calculam e, numa campanha personalizada, os que a mesa acrescentou (a acertar na ficha). */
export function recursosDoRascunho(r: Rascunho, s: Sistema = catalogoDe(r.sistema)): RecursoRascunho[] {
  const calculados = recursosCalculados(r, s);
  const ja = new Set(calculados.map((x) => x.chave));
  const daMesa = s.recursos.filter((x) => !ja.has(x.chave)).map((x) => ({ chave: x.chave, valor: cheio(10), formula: 'da mesa: acerta-o na ficha' }));
  return calculados.length ? [...calculados, ...daMesa] : [];
}

function recursosCalculados(r: Rascunho, s: Sistema): RecursoRascunho[] {
  const a = atributosFinais(r);
  if (r.sistema === 'ordem') {
    const classe = (r.escolhas.classe ?? 'combatente') as ordemR.ClasseOrdem;
    const v = ordemR.recursosIniciais(classe, a as ordemR.AtributosOrdem);
    const base = { pv: v.pv - (a.VIG ?? 0), pe: v.pe - (a.PRE ?? 0) };
    return [
      { chave: 'pv', valor: cheio(v.pv), formula: `${base.pv} + Vigor ${a.VIG ?? 0}` },
      { chave: 'pe', valor: cheio(v.pe), formula: `${base.pe} + Presença ${a.PRE ?? 0}` },
      { chave: 'san', valor: cheio(v.san), formula: 'da classe' },
    ];
  }
  if (r.sistema === 'dnd5e') {
    const dv = opcaoDe(s, 'classe', r)?.dadoVida ?? 8;
    const mod = dnd.modificador(a.CON ?? 10);
    return [
      { chave: 'pv', valor: cheio(dnd.pvIniciais(dv, a.CON ?? 10)), formula: `d${dv} no máximo (${dv}) ${mod < 0 ? '−' : '+'} CON ${Math.abs(mod)}` },
      { chave: 'dv', valor: cheio(1), formula: `1 d${dv} por nível` },
    ];
  }
  if (r.sistema === 'vtm5') {
    const v = vtm.recursosIniciais(a, r.escolhas.geracao ?? 'neonato');
    const formulas: Record<string, string> = {
      vitalidade: `Vigor ${a.VIG ?? 1} + 3`, vontade: `Autocontrolo ${a.AUT ?? 1} + Determinação ${a.DET ?? 1}`,
      fome: 'começa em 1', humanidade: r.escolhas.geracao === 'ancilla' ? 'começa em 7, menos 1 (ancilla)' : 'começa em 7', potencia: 'da geração',
    };
    return Object.entries(v).map(([chave, valor]) => ({ chave, valor, formula: formulas[chave] ?? '' }));
  }
  return [];
}

/** A ficha que se envia para POST /characters. */
export function fichaDoRascunho(r: Rascunho, s: Sistema = catalogoDe(r.sistema)): FichaNova {
  const atributoDe = (nome: string) => s.pericias.find((p) => p.nome === nome)?.atributo;
  const attributes = atributosFinais(r);
  const resources = Object.fromEntries(recursosDoRascunho(r, s).map((x) => [x.chave, x.valor]));
  let skills: FichaNova['skills'];
  let origin: string | undefined;
  let classe: string | undefined;
  let descricao = r.conceito.trim();
  let level: number | undefined;

  if (r.sistema === 'vtm5') {
    skills = Object.entries(r.pontosPericias ?? {}).filter(([, v]) => v > 0)
      .map(([nome, v]) => ({ nome, atributo: atributoDe(nome), bonus: v, treinada: true }));
    origin = opcaoDe(s, 'cla', r)?.nome;
    classe = opcaoDe(s, 'predador', r)?.nome;
  } else {
    const p = periciasDoPasso(r, s);
    const bonus = r.sistema === 'dnd5e' ? dnd.proficiencia(1) : ordemR.BONUS_TREINO.treinado;
    const nomes = [...new Set([...p.fixas.map((f) => f.nome), ...(r.pares ?? []), ...r.pericias])];
    skills = nomes.map((nome) => ({ nome, atributo: atributoDe(nome), bonus, treinada: true }));
    if (r.sistema === 'dnd5e') {
      origin = opcaoDe(s, 'antecedente', r)?.nome;
      classe = opcaoDe(s, 'classe', r)?.nome;
      level = 1;
      const especie = opcaoDe(s, 'especie', r)?.nome;
      if (especie) descricao = [especie, descricao].filter(Boolean).join(' · ');
    } else {
      origin = opcaoDe(s, 'origem', r)?.nome;
      classe = opcaoDe(s, 'classe', r)?.nome;
    }
  }

  return {
    name: r.nome.trim(), system: s.nome, attributes, resources,
    skills: skills.map(({ atributo, ...k }) => (atributo ? { ...k, atributo } : k)) as FichaNova['skills'],
    ...(r.campanha ? { campaignId: r.campanha } : {}),
    ...(r.retrato ? { avatarUrl: r.retrato } : {}),
    ...(origin ? { origin } : {}),
    ...(classe ? { class: classe } : {}),
    ...(level ? { level } : {}),
    ...(descricao ? { descricao: descricao.slice(0, 500) } : {}),
  };
}
