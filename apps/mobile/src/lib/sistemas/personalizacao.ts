import type { Atributo, Escolha, Opcao, Pericia, Recurso, Referencia, Sistema } from './tipos';

/**
 * Personalização do sistema de uma campanha (formato v1): uma camada que o mestre guarda na campanha e que se aplica
 * por cima do catálogo base. Cada lista é herdada (ausente), ajustada (itens novos ou alterados, pela chave, e
 * escondidos) ou substituída. O id, o nome, a resolução dos testes e o dado base são sempre os do sistema: o serviço
 * Dados escolhe a regra pelo nome guardado na ficha.
 * O servidor valida a forma e os limites (services/campaigns/src/controllers/personalizacao.js, com os mesmos LIMITES);
 * aqui validam-se as referências cruzadas, e a fusão saneia o que deixou de existir em vez de falhar.
 */
export const LIMITES = {
  bytes: 64 * 1024,
  atributos: 12,
  pericias: 80,
  escolhas: 6,
  opcoes: 40,
  recursos: 8,
  referencias: 10,
  linhas: 20,
  guia: 20,
  textoGuia: 300,
  resumo: 600,
  nome: 60,
  descricao: 300,
  notas: 2000,
} as const;

export type Ajuste<T> = { modo: 'ajustar'; itens?: T[]; esconder?: string[] } | { modo: 'substituir'; itens: T[] };

export type Personalizacao = {
  v: 1;
  /** Nome da variante da mesa ("Mesa da Rita"). */
  titulo?: string;
  /** O que o mestre quer que a mesa saiba sobre as mudanças. */
  notas?: string;
  geracao?: string;
  niveis?: string;
  atributos?: Ajuste<Atributo>;
  pericias?: Ajuste<Pericia>;
  escolhas?: Ajuste<Escolha>;
  /** Opções de cada escolha (origem, classe, clã…), pela id da escolha; aplicam-se depois de `escolhas`. */
  opcoes?: Record<string, Ajuste<Opcao>>;
  recursos?: Ajuste<Recurso>;
  referencias?: Ajuste<Referencia>;
  guia?: Partial<Sistema['guia']>;
};

/** As listas que se personalizam, com a chave que identifica cada item. */
export const CHAVES = {
  atributos: (a: Atributo) => a.id,
  pericias: (p: Pericia) => p.nome,
  escolhas: (e: Escolha) => e.id,
  opcoes: (o: Opcao) => o.id,
  recursos: (r: Recurso) => r.chave,
  referencias: (r: Referencia) => r.titulo,
};
export type Secao = keyof typeof CHAVES;
type ListaSecao = Exclude<Secao, 'opcoes'>;
const SECOES: ListaSecao[] = ['atributos', 'pericias', 'escolhas', 'recursos', 'referencias'];

/** Chaves comparam-se sem maiúsculas nem espaços nas pontas ("Furtividade" e "furtividade " são a mesma). */
export const chaveNormal = (s: string) => s.normalize('NFC').trim().toLowerCase();
/** JSON com as chaves ordenadas: o Postgres (JSONB) devolve os objetos com outra ordem, e isso não é uma mudança. */
const estavel = (v: unknown): unknown => (Array.isArray(v) ? v.map(estavel)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, estavel((v as Record<string, unknown>)[k])])) : v);
/** Igualdade profunda que ignora a ordem das chaves (não a dos arrays). */
export const iguais = (a: unknown, b: unknown) => JSON.stringify(estavel(a)) === JSON.stringify(estavel(b));
const igual = iguais;
const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function lerPersonalizacao(v: unknown): Personalizacao | null {
  return objeto(v) && v.v === 1 ? (v as Personalizacao) : null;
}

function ehAjuste<T>(a: unknown): a is Ajuste<T> {
  if (!objeto(a)) return false;
  return a.modo === 'ajustar' || (a.modo === 'substituir' && Array.isArray(a.itens));
}

/** Itens com uma chave de texto (o resto ignora-se), sem repetidos (fica o primeiro). */
function validos<T>(itens: unknown, chave: (t: T) => string): T[] {
  if (!Array.isArray(itens)) return [];
  const vistos = new Set<string>();
  return itens.filter((i): i is T => {
    if (!objeto(i)) return false;
    const c = chave(i as T);
    if (typeof c !== 'string' || vistos.has(chaveNormal(c))) return false;
    vistos.add(chaveNormal(c));
    return true;
  });
}

/** Aplica o ajuste de uma lista: os alterados ficam no lugar do original, os novos vão para o fim. */
export function aplicar<T>(base: T[], a: unknown, chave: (t: T) => string): T[] {
  if (!ehAjuste<T>(a)) return base;
  const itens = validos(a.itens, chave);
  if (a.modo === 'substituir') return itens;
  const escondidos = new Set((Array.isArray(a.esconder) ? a.esconder : []).filter((e) => typeof e === 'string').map(chaveNormal));
  const porChave = new Map(itens.map((i) => [chaveNormal(chave(i)), i]));
  const naBase = new Set(base.map((b) => chaveNormal(chave(b))));
  const resultado = base.filter((b) => !escondidos.has(chaveNormal(chave(b)))).map((b) => porChave.get(chaveNormal(chave(b))) ?? b);
  for (const i of itens) {
    const c = chaveNormal(chave(i));
    if (!naBase.has(c) && !escondidos.has(c)) resultado.push(i);
  }
  return resultado;
}

const ajusteDaEscolha = (p: Personalizacao, id: string): unknown =>
  objeto(p.opcoes) && Object.prototype.hasOwnProperty.call(p.opcoes, id) ? p.opcoes[id] : undefined;

/** Tira de uma opção as perícias e atributos que já não existem; nunca pede mais perícias do que há para escolher. */
function sanearOpcao(o: Opcao, pericias: Set<string>, atributos: Set<string>, total: number): Opcao {
  const r: Opcao = { ...o };
  if (o.pericias) r.pericias = o.pericias.filter((p) => pericias.has(chaveNormal(p)));
  if (o.aumentos) r.aumentos = o.aumentos.filter((a) => atributos.has(a));
  if (o.salvaguardas) r.salvaguardas = o.salvaguardas.filter((a) => atributos.has(a));
  if (o.escolherPericias) {
    const de = o.escolherPericias.de?.filter((p) => pericias.has(chaveNormal(p)));
    const disponiveis = de ? de.length : total;
    r.escolherPericias = { ...o.escolherPericias, quantas: Math.max(0, Math.min(o.escolherPericias.quantas, disponiveis)), ...(de ? { de } : {}) };
  }
  return r;
}

const listaDeTexto = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined;

/** O catálogo que a campanha usa: o base com a personalização por cima. Nunca lança erro; sem personalização, é o base. */
export function catalogoDaCampanha(base: Sistema, bruto: unknown): Sistema {
  const p = lerPersonalizacao(bruto);
  if (!p) return base;
  const atributos = aplicar(base.atributos, p.atributos, CHAVES.atributos);
  const ids = new Set(atributos.map((a) => a.id));
  const pericias = aplicar(base.pericias, p.pericias, CHAVES.pericias).filter((x) => ids.has(x.atributo));
  const nomes = new Set(pericias.map((x) => chaveNormal(x.nome)));
  const escolhas = aplicar(base.escolhas, p.escolhas, CHAVES.escolhas).map((e) => ({
    ...e,
    opcoes: aplicar(Array.isArray(e.opcoes) ? e.opcoes : [], ajusteDaEscolha(p, e.id), CHAVES.opcoes).map((o) => sanearOpcao(o, nomes, ids, pericias.length)),
  }));
  const g = objeto(p.guia) ? p.guia : {};
  const guia = {
    resumo: typeof g.resumo === 'string' ? g.resumo : base.guia.resumo,
    comoJogar: listaDeTexto(g.comoJogar) ?? base.guia.comoJogar,
    mestre: listaDeTexto(g.mestre) ?? base.guia.mestre,
    jogadores: listaDeTexto(g.jogadores) ?? base.guia.jogadores,
    sessaoZero: listaDeTexto(g.sessaoZero) ?? base.guia.sessaoZero,
  };
  const titulo = typeof p.titulo === 'string' ? p.titulo.trim() : '';
  const notas = typeof p.notas === 'string' ? p.notas.trim() : '';
  return {
    ...base,
    atributos,
    pericias,
    escolhas,
    recursos: aplicar(base.recursos, p.recursos, CHAVES.recursos).slice(0, LIMITES.recursos),
    referencias: aplicar(base.referencias, p.referencias, CHAVES.referencias),
    guia,
    geracao: typeof p.geracao === 'string' && p.geracao.trim() ? p.geracao : base.geracao,
    niveis: typeof p.niveis === 'string' && p.niveis.trim() ? p.niveis : base.niveis,
    assistente: assistenteDisponivel(base, p),
    ...(titulo ? { variante: titulo } : {}),
    ...(notas ? { notasDaMesa: notas } : {}),
  };
}

/**
 * O que as regras do livro (em código, no assistente) dão por certo em cada sistema: escolhas cujas opções têm números
 * fixos nas regras, e perícias que a criação dá sempre.
 */
type Regras = { escolhas: string[]; pericias: string[]; recursos: string[]; todasAsPericias?: boolean };
const REGRAS: Partial<Record<Sistema['id'], Regras>> = {
  ordem: { escolhas: ['classe'], pericias: ['Ocultismo', 'Vontade', 'Luta', 'Pontaria', 'Fortitude', 'Reflexos'], recursos: ['pv', 'pe', 'san'] },
  // Os modelos de pontos de Vampiro (Equilibrado, Especialista…) contam com as 27 perícias.
  vtm5: { escolhas: ['geracao'], pericias: [], recursos: ['vitalidade', 'vontade', 'fome', 'humanidade', 'potencia'], todasAsPericias: true },
  dnd5e: { escolhas: [], pericias: [], recursos: ['pv', 'dv'] },
};

/**
 * O assistente de criação segue as regras do livro: fica disponível enquanto a personalização não mexe no que essas
 * regras usam (atributos, escolhas, opções com números fixos, perícias que dão sempre). Se mexer, cria-se no formulário.
 */
export function assistenteDisponivel(base: Sistema, bruto: unknown): boolean {
  if (!base.assistente) return false;
  const p = lerPersonalizacao(bruto);
  if (!p) return true;
  const regras: Regras = REGRAS[base.id] ?? { escolhas: [], pericias: [], recursos: [] };
  const naBase = <T,>(lista: T[], chave: (t: T) => string, c: string) => lista.some((b) => chaveNormal(chave(b)) === chaveNormal(c));

  const at = p.atributos;
  if (ehAjuste<Atributo>(at)) {
    if (at.modo === 'substituir' || at.esconder?.length) return false;
    if (validos(at.itens, CHAVES.atributos).some((i) => !naBase(base.atributos, CHAVES.atributos, i.id))) return false;
  }
  if (ehAjuste<Escolha>(p.escolhas)) return false;
  for (const id of regras.escolhas) {
    const a = ajusteDaEscolha(p, id);
    if (!ehAjuste<Opcao>(a)) continue;
    if (a.modo === 'substituir') return false;
    const opcoes = base.escolhas.find((e) => e.id === id)?.opcoes ?? [];
    if (validos(a.itens, CHAVES.opcoes).some((o) => !naBase(opcoes, CHAVES.opcoes, o.id))) return false;
  }
  const pe = p.pericias;
  if (ehAjuste<Pericia>(pe)) {
    if (pe.modo === 'substituir') return false;
    const fixas = new Set(regras.pericias.map(chaveNormal));
    if ((pe.esconder ?? []).some((n) => fixas.has(chaveNormal(n)))) return false;
    if (regras.todasAsPericias && pe.esconder?.length) return false;
  }
  // Recursos que as regras calculam: tirá-los (ou substituir a lista) deixava a ficha com o que a mesa não quer.
  const re = p.recursos;
  if (ehAjuste<Recurso>(re)) {
    if (re.modo === 'substituir') return false;
    const calculados = new Set(regras.recursos);
    if ((re.esconder ?? []).some((k) => calculados.has(chaveNormal(k)))) return false;
  }
  // Passos impossíveis: uma escolha sem opções, ou um antecedente de D&D sem os aumentos que a regra pede (+2/+1 ou +1/+1/+1).
  const fundido = { atributos: aplicar(base.atributos, p.atributos, CHAVES.atributos) };
  const ids = new Set(fundido.atributos.map((a) => a.id));
  for (const e of base.escolhas) {
    const opcoes = aplicar(e.opcoes, ajusteDaEscolha(p, e.id), CHAVES.opcoes);
    if (!opcoes.length) return false;
    if (base.id === 'dnd5e' && e.id === 'antecedente' && opcoes.some((o) => (o.aumentos ?? []).filter((a) => ids.has(a)).length < 2)) return false;
  }
  return true;
}

export const tamanhoBytes = (p: unknown) => new TextEncoder().encode(JSON.stringify(p ?? null)).length;

const ROTULO: Record<ListaSecao, string> = { atributos: 'Atributos', pericias: 'Perícias', escolhas: 'Escolhas', recursos: 'Recursos', referencias: 'Referências' };

/** Problemas que o mestre tem de resolver antes de guardar (as referências cruzadas, que o servidor não conhece). */
export function problemasPersonalizacao(base: Sistema, bruto: unknown): string[] {
  const p = lerPersonalizacao(bruto);
  if (!p) return [];
  const erros: string[] = [];
  for (const s of SECOES) {
    const a = p[s];
    if (!ehAjuste(a) || !Array.isArray(a.itens)) continue;
    const vistos = new Set<string>();
    for (const i of a.itens as never[]) {
      const c = chaveNormal((CHAVES[s] as (x: never) => string)(i) ?? '');
      if (vistos.has(c)) erros.push(`"${c}" está repetido em ${ROTULO[s]}.`);
      vistos.add(c);
    }
  }
  // Só se verifica o que o mestre escreveu: o que o catálogo dava e deixou de existir (porque se escondeu) a fusão limpa.
  const atributos = aplicar(base.atributos, p.atributos, CHAVES.atributos);
  const ids = new Set(atributos.map((a) => a.id));
  const escritas = ehAjuste<Pericia>(p.pericias) ? validos(p.pericias.itens, CHAVES.pericias) : [];
  for (const x of escritas) if (!ids.has(x.atributo)) erros.push(`A perícia "${x.nome}" usa o atributo ${x.atributo}, que não existe.`);
  const nomes = new Set(aplicar(base.pericias, p.pericias, CHAVES.pericias).map((x) => chaveNormal(x.nome)));
  const escolhasEscritas = new Set(ehAjuste<Escolha>(p.escolhas) ? validos(p.escolhas.itens, CHAVES.escolhas).map((e) => e.id) : []);
  for (const e of aplicar(base.escolhas, p.escolhas, CHAVES.escolhas)) {
    const a = ajusteDaEscolha(p, e.id);
    const opcoesEscritas = new Set(ehAjuste<Opcao>(a) ? validos(a.itens, CHAVES.opcoes).map((o) => o.id) : []);
    for (const o of aplicar(e.opcoes ?? [], a, CHAVES.opcoes)) {
      if (!escolhasEscritas.has(e.id) && !opcoesEscritas.has(o.id)) continue;
      const falta = [...(o.pericias ?? []), ...(o.escolherPericias?.de ?? [])].filter((n) => !nomes.has(chaveNormal(n)));
      if (falta.length) erros.push(`${e.titulo} "${o.nome}" dá perícias que não existem: ${falta.join(', ')}.`);
    }
  }
  if (aplicar(base.recursos, p.recursos, CHAVES.recursos).length > LIMITES.recursos) erros.push(`No máximo ${LIMITES.recursos} recursos.`);
  // As mesmas regras que o servidor (para avisar aqui em vez de dar "Não foi possível guardar").
  if (ehAjuste<Recurso>(p.recursos)) {
    for (const r of validos(p.recursos.itens, CHAVES.recursos)) if (!/^[a-z]{2,14}$/.test(r.chave)) erros.push(`O recurso "${r.nome}" precisa de uma chave de 2 a 14 letras.`);
  }
  for (const a of Object.values(objeto(p.opcoes) ? p.opcoes : {})) {
    if (!ehAjuste<Opcao>(a)) continue;
    for (const o of (Array.isArray(a.itens) ? a.itens : []) as Opcao[]) {
      if (!objeto(o)) continue;
      if (typeof o.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(o.id)) erros.push(`A opção "${o.nome ?? ''}" precisa de um nome com letras ou números.`);
      if ((o.pericias?.length ?? 0) > 20) erros.push(`A opção "${o.nome}" dá mais de 20 perícias.`);
      if (o.detalhes?.some((d) => !String(d).trim())) erros.push(`A opção "${o.nome}" tem um detalhe vazio.`);
    }
  }
  const g = objeto(p.guia) ? p.guia : {};
  const TITULOS: Record<string, string> = { comoJogar: 'Como se joga', mestre: 'Para o mestre', jogadores: 'Para os jogadores', sessaoZero: 'Sessão zero' };
  if (typeof g.resumo === 'string' && g.resumo.length > LIMITES.resumo) erros.push(`O resumo do guia vai até ${LIMITES.resumo} caracteres.`);
  for (const [k, t] of Object.entries(TITULOS)) {
    const l = g[k as keyof typeof g];
    if (!Array.isArray(l)) continue;
    if (l.length > LIMITES.guia) erros.push(`${t}: no máximo ${LIMITES.guia} frases.`);
    else if (l.some((f) => String(f).length > LIMITES.textoGuia)) erros.push(`${t}: cada frase vai até ${LIMITES.textoGuia} caracteres.`);
  }
  if (tamanhoBytes(p) > LIMITES.bytes) erros.push('A personalização passa dos 64 KB: encurta descrições ou tira itens.');
  return erros;
}

export type Contagem = { novos: number; alterados: number; escondidos: number; substituida: boolean };

function contar<T>(base: T[], a: unknown, chave: (t: T) => string): Contagem {
  const c: Contagem = { novos: 0, alterados: 0, escondidos: 0, substituida: false };
  if (!ehAjuste<T>(a)) return c;
  if (a.modo === 'substituir') return { ...c, substituida: true };
  const porChave = new Map(base.map((b) => [chaveNormal(chave(b)), b]));
  for (const i of validos(a.itens, chave)) {
    const b = porChave.get(chaveNormal(chave(i)));
    if (!b) c.novos++;
    else if (!igual(b, i)) c.alterados++;
  }
  c.escondidos = new Set((a.esconder ?? []).map(chaveNormal).filter((e) => porChave.has(e))).size;
  return c;
}

/** Quanto mudou em cada secção (para o editor e para o resumo que os jogadores veem). */
export function diferencas(base: Sistema, bruto: unknown) {
  const p = lerPersonalizacao(bruto) ?? { v: 1 as const };
  const listas = Object.fromEntries(SECOES.map((s) => [s, contar(base[s] as never[], p[s], CHAVES[s] as (t: never) => string)])) as Record<ListaSecao, Contagem>;
  const opcoes = Object.fromEntries(base.escolhas.map((e) => [e.id, contar(e.opcoes, ajusteDaEscolha(p, e.id), CHAVES.opcoes)]));
  const g = objeto(p.guia) ? p.guia : {};
  const guia = (Object.keys(base.guia) as (keyof Sistema['guia'])[]).some((k) => g[k] !== undefined && !igual(g[k], base.guia[k]));
  return { ...listas, opcoes, guia };
}

const mudou = (c: Contagem) => c.substituida || c.novos + c.alterados + c.escondidos > 0;

/** Nome de cada secção no singular e no plural, e se é feminino (para "nova"/"novo"). */
const NOMES: Record<ListaSecao | 'opcoes', [string, string, boolean]> = {
  atributos: ['atributo', 'atributos', false],
  pericias: ['perícia', 'perícias', true],
  escolhas: ['escolha', 'escolhas', true],
  opcoes: ['opção', 'opções', true],
  recursos: ['recurso', 'recursos', false],
  referencias: ['referência', 'referências', true],
};

const juntar = (partes: string[]) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`);

function frase(secao: ListaSecao | 'opcoes', c: Contagem, onde = ''): string {
  const [um, varios, fem] = NOMES[secao];
  if (c.substituida) return `${varios}${onde} ${fem ? 'substituídas' : 'substituídos'}`;
  const adj = (n: number, m: string, f: string) => (fem ? f : m) + (n === 1 ? '' : 's');
  const partes = [
    c.novos && `${c.novos} ${c.novos === 1 ? um : varios} ${adj(c.novos, 'novo', 'nova')}`,
    c.alterados && `${c.alterados} ${adj(c.alterados, 'alterado', 'alterada')}`,
    c.escondidos && `${c.escondidos} ${adj(c.escondidos, 'escondido', 'escondida')}`,
  ].filter((x): x is string => !!x);
  // O nome da secção vai na primeira parte; se a primeira não for "novos", acrescenta-se.
  if (!c.novos) partes[0] = partes[0].replace(/^(\d+) /, (_, n) => `${n} ${Number(n) === 1 ? um : varios} `);
  return `${juntar(partes)}${onde}`;
}

/** Uma linha para os jogadores: "1 perícia nova, 1 alterada e 1 escondida; recursos substituídos." */
export function resumoMudancas(base: Sistema, bruto: unknown): string {
  if (!lerPersonalizacao(bruto)) return '';
  const d = diferencas(base, bruto);
  const partes = SECOES.filter((s) => mudou(d[s])).map((s) => frase(s, d[s]));
  for (const e of base.escolhas) if (mudou(d.opcoes[e.id])) partes.push(frase('opcoes', d.opcoes[e.id], ` em ${e.titulo}`));
  if (d.guia) partes.push('guia ajustado');
  const texto = partes.join('; ');
  return texto ? `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.` : '';
}

// ——— Operações do editor (puras: recebem o ajuste de uma secção e devolvem o novo) ———

export type EstadoItem = 'original' | 'alterado' | 'novo' | 'escondido';

/** Tira um ajuste que já não muda nada (volta a herdar). */
function limpar<T>(a: Ajuste<T>): Ajuste<T> | undefined {
  if (a.modo === 'substituir') return a;
  const itens = a.itens?.length ? a.itens : undefined;
  const esconder = a.esconder?.length ? a.esconder : undefined;
  if (!itens && !esconder) return undefined;
  return { modo: 'ajustar', ...(itens ? { itens } : {}), ...(esconder ? { esconder } : {}) };
}

export function estadoItem<T>(base: T[], a: Ajuste<T> | undefined, chaveItem: string, chave: (t: T) => string): EstadoItem {
  const c = chaveNormal(chaveItem);
  const b = base.find((x) => chaveNormal(chave(x)) === c);
  const i = a?.itens?.find((x) => chaveNormal(chave(x)) === c);
  if (a?.modo === 'substituir') return !i ? 'escondido' : !b ? 'novo' : igual(b, i) ? 'original' : 'alterado';
  if (a?.esconder?.some((e) => chaveNormal(e) === c)) return 'escondido';
  if (i) return !b ? 'novo' : igual(b, i) ? 'original' : 'alterado';
  return 'original';
}

/** Guarda um item (novo ou editado). `chaveAntiga` é a que tinha antes, se o mestre a mudou num item novo. */
export function guardarItem<T>(a: Ajuste<T> | undefined, base: T[], item: T, chave: (t: T) => string, chaveAntiga?: string): Ajuste<T> | undefined {
  const c = chaveNormal(chave(item));
  const fora = (x: T) => chaveNormal(chave(x)) !== c && (!chaveAntiga || chaveNormal(chave(x)) !== chaveNormal(chaveAntiga));
  if (a?.modo === 'substituir') {
    const pos = a.itens.findIndex((x) => !fora(x));
    const itens = a.itens.filter(fora);
    itens.splice(pos < 0 ? itens.length : pos, 0, item);
    return { modo: 'substituir', itens };
  }
  const b = base.find((x) => chaveNormal(chave(x)) === c);
  const itens = (a?.itens ?? []).filter(fora);
  if (!b || !igual(b, item)) itens.push(item);
  const esconder = (a?.esconder ?? []).filter((e) => chaveNormal(e) !== c);
  return limpar({ modo: 'ajustar', itens, esconder });
}

/** Esconde um item do catálogo; um item que só existe na mesa apaga-se. */
export function esconderItem<T>(a: Ajuste<T> | undefined, chaveItem: string, base: T[], chave: (t: T) => string): Ajuste<T> | undefined {
  const c = chaveNormal(chaveItem);
  const itens = (a?.itens ?? []).filter((x) => chaveNormal(chave(x)) !== c);
  if (a?.modo === 'substituir') return { modo: 'substituir', itens };
  const naBase = base.some((x) => chaveNormal(chave(x)) === c);
  const esconder = [...(a?.esconder ?? []).filter((e) => chaveNormal(e) !== c), ...(naBase ? [chaveItem] : [])];
  return limpar({ modo: 'ajustar', itens, esconder });
}

export function mostrarItem<T>(a: Ajuste<T> | undefined, chaveItem: string): Ajuste<T> | undefined {
  if (!a || a.modo === 'substituir') return a;
  return limpar({ ...a, esconder: (a.esconder ?? []).filter((e) => chaveNormal(e) !== chaveNormal(chaveItem)) });
}

/** Volta ao original do catálogo (desfaz a alteração e mostra-o se estava escondido). */
export function reporItem<T>(a: Ajuste<T> | undefined, chaveItem: string, chave: (t: T) => string): Ajuste<T> | undefined {
  if (!a || a.modo === 'substituir') return a;
  const c = chaveNormal(chaveItem);
  return limpar({ modo: 'ajustar', itens: (a.itens ?? []).filter((x) => chaveNormal(chave(x)) !== c), esconder: (a.esconder ?? []).filter((e) => chaveNormal(e) !== c) });
}

/** Passa a secção a uma lista própria, a partir do que se vê agora (para editar como cópia). */
export function substituirSecao<T>(base: T[], a: Ajuste<T> | undefined, chave: (t: T) => string): Ajuste<T> {
  return { modo: 'substituir', itens: aplicar(base, a, chave) };
}

/** Todas as listas vazias: o mestre constrói o sistema de raiz (a resolução dos testes continua a do sistema). */
export function comecarDoZero(): Personalizacao {
  const vazio = { modo: 'substituir' as const, itens: [] };
  // As escolhas (origem, classe…) ficam: sem elas não há onde pôr opções; as opções esvaziam-se em cada secção.
  return { v: 1, atributos: vazio, pericias: vazio, recursos: vazio, referencias: vazio };
}

export type LinhaEditor<T> = { item: T; estado: EstadoItem; original?: T };

/**
 * O que o editor mostra numa secção: herdada ou ajustada, o livro pela ordem dele (alterados com o original ao lado,
 * escondidos no lugar para se poderem mostrar) e os novos no fim; substituída, só a lista da mesa.
 */
export function linhasDoEditor<T>(base: T[], a: Ajuste<T> | undefined, chave: (t: T) => string): LinhaEditor<T>[] {
  const porChave = new Map(base.map((b) => [chaveNormal(chave(b)), b]));
  if (a?.modo === 'substituir') {
    return validos<T>(a.itens, chave).map((i) => {
      const b = porChave.get(chaveNormal(chave(i)));
      return { item: i, estado: !b ? 'novo' : igual(b, i) ? 'original' : 'alterado', ...(b && !igual(b, i) ? { original: b } : {}) };
    });
  }
  const itens = new Map(validos<T>(a?.itens, chave).map((i) => [chaveNormal(chave(i)), i]));
  const escondidos = new Set((a?.esconder ?? []).map(chaveNormal));
  const linhas: LinhaEditor<T>[] = base.map((b) => {
    const c = chaveNormal(chave(b));
    if (escondidos.has(c)) return { item: b, estado: 'escondido' };
    const i = itens.get(c);
    return i && !igual(i, b) ? { item: i, estado: 'alterado', original: b } : { item: b, estado: 'original' };
  });
  for (const [c, i] of itens) if (!porChave.has(c)) linhas.push({ item: i, estado: 'novo' });
  return linhas;
}

/** Chave estável a partir de um nome ("Caçador de Recompensas" → "cacador-de-recompensas"). */
export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Chave de um recurso novo a partir do nome: só letras minúsculas, até 14 (a regra do servidor). */
export const chaveRecurso = (nome: string) => slug(nome).replace(/[^a-z]/g, '').slice(0, 14).replace(/^(.)$/, '');
