import { describe, expect, it } from 'vitest';
import { catalogoDe, SISTEMAS } from './index';
import {
  assistenteDisponivel, catalogoDaCampanha, comecarDoZero, diferencas, esconderItem, estadoItem, guardarItem, LIMITES, lerPersonalizacao,
  CHAVES, chaveRecurso, iguais, linhasDoEditor, slug, mostrarItem, problemasPersonalizacao, reporItem, resumoMudancas, substituirSecao, tamanhoBytes, type Personalizacao } from './personalizacao';
import type { Pericia, Sistema } from './tipos';

const DND = catalogoDe('dnd5e');
const ORDEM = catalogoDe('ordem');
const congelar = <T,>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(congelar); Object.freeze(o); }
  return o;
};
const nomes = (s: Sistema) => s.pericias.map((p) => p.nome);
const navegacao: Pericia = { nome: 'Navegação', atributo: 'INT', descricao: 'Orientar-se no mar.' };

describe('lerPersonalizacao', () => {
  it('só aceita objetos da versão 1', () => {
    expect(lerPersonalizacao({ v: 1 })).toEqual({ v: 1 });
    for (const mau of [null, undefined, 'x', 3, [], { v: 2 }, {}]) expect(lerPersonalizacao(mau)).toBeNull();
  });
});

describe('catalogoDaCampanha', () => {
  it('sem personalização (ou com lixo) devolve o catálogo base, sem o mudar', () => {
    const base = congelar(structuredClone(DND));
    for (const p of [null, undefined, { v: 2 }, 'lixo', { v: 1 }]) expect(catalogoDaCampanha(base, p)).toEqual(base);
  });

  it('ajustar: altera no sítio, esconde e acrescenta no fim', () => {
    const p: Personalizacao = { v: 1, pericias: { modo: 'ajustar', itens: [{ ...DND.pericias[0], descricao: 'Da mesa.' }, navegacao], esconder: [DND.pericias[1].nome] } };
    const s = catalogoDaCampanha(DND, p);
    expect(s.pericias[0].descricao).toBe('Da mesa.');
    expect(nomes(s)).not.toContain(DND.pericias[1].nome);
    expect(nomes(s).at(-1)).toBe('Navegação');
    expect(s.pericias).toHaveLength(DND.pericias.length);
  });

  it('as chaves comparam-se sem maiúsculas', () => {
    const s = catalogoDaCampanha(DND, { v: 1, pericias: { modo: 'ajustar', esconder: [DND.pericias[0].nome.toUpperCase()] } });
    expect(nomes(s)).not.toContain(DND.pericias[0].nome);
  });

  it('substituir: a lista passa a ser só a da mesa, mesmo vazia', () => {
    expect(catalogoDaCampanha(DND, { v: 1, pericias: { modo: 'substituir', itens: [navegacao] } }).pericias).toEqual([navegacao]);
    expect(catalogoDaCampanha(DND, { v: 1, referencias: { modo: 'substituir', itens: [] } }).referencias).toEqual([]);
  });

  it('opções novas e escondidas numa escolha (classe de Ordem)', () => {
    const s = catalogoDaCampanha(ORDEM, { v: 1, opcoes: { classe: { modo: 'ajustar', esconder: ['ocultista'], itens: [{ id: 'cacador', nome: 'Caçador', descricao: '' }] } } });
    const classe = s.escolhas.find((e) => e.id === 'classe')!;
    expect(classe.opcoes.map((o) => o.id)).toEqual(['combatente', 'especialista', 'cacador']);
  });

  it('o guia muda só nos campos dados; título e notas da mesa', () => {
    const s = catalogoDaCampanha(DND, { v: 1, titulo: 'Mesa da Rita', notas: 'Sem multiclasse.', guia: { mestre: ['Dá XP por sessão.'] } });
    expect(s.guia.mestre).toEqual(['Dá XP por sessão.']);
    expect(s.guia.comoJogar).toEqual(DND.guia.comoJogar);
    expect(s.variante).toBe('Mesa da Rita');
    expect(s.notasDaMesa).toBe('Sem multiclasse.');
  });

  it('saneia referências que deixaram de existir', () => {
    const escondida = DND.pericias[0];
    const s = catalogoDaCampanha(DND, {
      v: 1,
      pericias: { modo: 'ajustar', esconder: [escondida.nome], itens: [{ nome: 'Fantasma', atributo: 'XYZ', descricao: '' }] },
      atributos: { modo: 'ajustar', esconder: ['CAR'] },
    });
    expect(nomes(s)).not.toContain('Fantasma');
    expect(s.pericias.every((p) => p.atributo !== 'CAR')).toBe(true);
    for (const e of s.escolhas) for (const o of e.opcoes) {
      expect(o.pericias ?? []).not.toContain(escondida.nome);
      expect([...(o.aumentos ?? []), ...(o.salvaguardas ?? [])]).not.toContain('CAR');
      if (o.escolherPericias) {
        const disponiveis = o.escolherPericias.de?.length ?? s.pericias.length;
        expect(o.escolherPericias.quantas).toBeLessThanOrEqual(disponiveis);
        expect(o.escolherPericias.de ?? []).not.toContain(escondida.nome);
      }
    }
  });

  it('nunca passa de 8 recursos', () => {
    const itens = 'abcdefghij'.split('').map((l) => ({ chave: `r${l}x`, nome: l, descricao: '' }));
    expect(catalogoDaCampanha(DND, { v: 1, recursos: { modo: 'ajustar', itens } }).recursos).toHaveLength(LIMITES.recursos);
  });

  it('o id, o nome, a resolução e o dado base são sempre os do sistema', () => {
    const lixo = { v: 1, id: 'coc7', nome: 'Outro', resolucao: { modo: 'd100', resumo: '' }, dadoBase: 'd100', licenca: null };
    for (const { id } of SISTEMAS) {
      const base = catalogoDe(id);
      const s = catalogoDaCampanha(base, { ...lixo, ...comecarDoZero() });
      expect([s.id, s.nome, s.resolucao, s.dadoBase, s.licenca]).toEqual([base.id, base.nome, base.resolucao, base.dadoBase, base.licenca]);
    }
  });
});

describe('assistenteDisponivel', () => {
  it('fica com o assistente quando só se acrescentam origens ou se mudam textos', () => {
    expect(assistenteDisponivel(DND, { v: 1, opcoes: { antecedente: { modo: 'ajustar', itens: [{ id: 'pirata', nome: 'Pirata', descricao: '', aumentos: ['FOR', 'DES', 'CON'] }] } } })).toBe(true);
    expect(assistenteDisponivel(ORDEM, { v: 1, guia: { resumo: 'X' }, pericias: { modo: 'ajustar', itens: [navegacao] } })).toBe(true);
  });
  it('desliga-o quando a mudança mexe no que as regras do livro usam', () => {
    expect(assistenteDisponivel(ORDEM, { v: 1, atributos: { modo: 'ajustar', itens: [{ id: 'SOR', nome: 'Sorte', descricao: '' }] } })).toBe(false);
    expect(assistenteDisponivel(DND, { v: 1, atributos: { modo: 'ajustar', esconder: ['CAR'] } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, opcoes: { classe: { modo: 'ajustar', itens: [{ id: 'cacador', nome: 'Caçador', descricao: '' }] } } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, pericias: { modo: 'ajustar', esconder: ['Ocultismo'] } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, pericias: { modo: 'substituir', itens: [] } })).toBe(false);
    expect(assistenteDisponivel(DND, { v: 1, escolhas: { modo: 'ajustar', esconder: ['classe'] } })).toBe(false);
  });
  it('desliga-o quando uma escolha fica sem opções (passo impossível)', () => {
    const origens = ORDEM.escolhas.find((e) => e.id === 'origem')!.opcoes.map((o) => o.id);
    expect(assistenteDisponivel(ORDEM, { v: 1, opcoes: { origem: { modo: 'ajustar', esconder: origens } } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, opcoes: { origem: { modo: 'ajustar', esconder: origens.slice(1) } } })).toBe(true);
  });
  it('D&D: um antecedente com menos de dois aumentos desliga-o', () => {
    expect(assistenteDisponivel(DND, { v: 1, opcoes: { antecedente: { modo: 'ajustar', itens: [{ id: 'pirata', nome: 'Pirata', descricao: '', aumentos: ['FOR'] }] } } })).toBe(false);
  });
  it('Vampiro: esconder perícias desliga-o (os modelos de pontos precisam delas todas)', () => {
    const vtm = catalogoDe('vtm5');
    expect(assistenteDisponivel(vtm, { v: 1, pericias: { modo: 'ajustar', esconder: [vtm.pericias[0].nome] } })).toBe(false);
  });
  it('tirar recursos que as regras calculam desliga-o; acrescentar um mantém', () => {
    expect(assistenteDisponivel(ORDEM, { v: 1, recursos: { modo: 'substituir', itens: [{ chave: 'vida', nome: 'Vida', descricao: '' }] } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, recursos: { modo: 'ajustar', esconder: ['pe'] } })).toBe(false);
    expect(assistenteDisponivel(ORDEM, { v: 1, recursos: { modo: 'ajustar', itens: [{ chave: 'fe', nome: 'Fé', descricao: '' }] } })).toBe(true);
  });
  it('mudar só o nome de um atributo mantém o assistente', () => {
    expect(assistenteDisponivel(DND, { v: 1, atributos: { modo: 'ajustar', itens: [{ id: 'CAR', nome: 'Carisma da mesa', descricao: '' }] } })).toBe(true);
  });
  it('sistemas sem assistente continuam sem ele', () => {
    expect(assistenteDisponivel(catalogoDe('coc7'), null)).toBe(false);
  });
});

describe('problemasPersonalizacao', () => {
  it('uma opção escrita pelo mestre com uma perícia que não existe é um problema', () => {
    const r = problemasPersonalizacao(DND, { v: 1, opcoes: { antecedente: { modo: 'ajustar', itens: [{ id: 'pirata', nome: 'Pirata', descricao: '', pericias: ['Remar'] }] } } });
    expect(r).toEqual(['Antecedente "Pirata" dá perícias que não existem: Remar.']);
  });
  it('sem problemas numa personalização normal', () => {
    expect(problemasPersonalizacao(DND, { v: 1, pericias: { modo: 'ajustar', itens: [navegacao] } })).toEqual([]);
  });
  it('avisa perícias com um atributo que não existe e itens repetidos', () => {
    const r = problemasPersonalizacao(DND, { v: 1, pericias: { modo: 'ajustar', itens: [{ nome: 'X', atributo: 'ZZZ', descricao: '' }, navegacao, { ...navegacao, nome: 'navegação' }] } });
    expect(r.some((m) => m.includes('ZZZ'))).toBe(true);
    expect(r.some((m) => m.toLowerCase().includes('repetid'))).toBe(true);
  });
  it('avisa quando passa do tamanho máximo', () => {
    const grande = Array.from({ length: 80 }, (_, i) => ({ nome: `P${i}`, atributo: 'SAB', descricao: 'x'.repeat(900) }));
    const p: Personalizacao = { v: 1, pericias: { modo: 'substituir', itens: grande } };
    expect(tamanhoBytes(p)).toBeGreaterThan(LIMITES.bytes);
    expect(problemasPersonalizacao(DND, p).some((m) => m.includes('64 KB'))).toBe(true);
  });
});

describe('diferencas e resumoMudancas', () => {
  it('conta o que é novo, alterado e escondido em cada secção', () => {
    const p: Personalizacao = { v: 1, pericias: { modo: 'ajustar', itens: [navegacao, { ...DND.pericias[0], descricao: 'x' }], esconder: [DND.pericias[1].nome] }, recursos: { modo: 'substituir', itens: [] } };
    const d = diferencas(DND, p);
    expect(d.pericias).toMatchObject({ novos: 1, alterados: 1, escondidos: 1, substituida: false });
    expect(d.recursos.substituida).toBe(true);
    expect(resumoMudancas(DND, p)).toBe('1 perícia nova, 1 alterada e 1 escondida; recursos substituídos.');
  });
  it('não conta escondidos repetidos nem um guia igual ao original', () => {
    const d = diferencas(DND, { v: 1, pericias: { modo: 'ajustar', esconder: [DND.pericias[0].nome, DND.pericias[0].nome.toLowerCase()] }, guia: { resumo: DND.guia.resumo } });
    expect(d.pericias.escondidos).toBe(1);
    expect(d.guia).toBe(false);
  });
  it('sem mudanças não há resumo', () => {
    expect(resumoMudancas(DND, null)).toBe('');
  });
});

describe('operações do editor', () => {
  const base = DND.pericias;
  const k = (p: Pericia) => p.nome;

  it('guardar um item igual ao original não cria alteração', () => {
    expect(guardarItem(undefined, base, base[0], k)).toBeUndefined();
  });
  it('guardar, esconder, mostrar e repor', () => {
    let a = guardarItem(undefined, base, { ...base[0], descricao: 'nova' }, k);
    expect(estadoItem(base, a, base[0].nome, k)).toBe('alterado');
    a = guardarItem(a, base, navegacao, k);
    expect(estadoItem(base, a, 'Navegação', k)).toBe('novo');
    a = esconderItem(a, base[1].nome, base, k);
    expect(estadoItem(base, a, base[1].nome, k)).toBe('escondido');
    a = mostrarItem(a, base[1].nome);
    expect(estadoItem(base, a, base[1].nome, k)).toBe('original');
    a = reporItem(a, base[0].nome, k);
    expect(estadoItem(base, a, base[0].nome, k)).toBe('original');
    a = esconderItem(a, 'Navegação', base, k); // um item novo não se esconde: apaga-se
    expect(a).toBeUndefined();
  });
  it('substituir parte da lista atual e permite editar como cópia', () => {
    const a = substituirSecao(base, { modo: 'ajustar', esconder: [base[0].nome] }, k);
    expect(a).toEqual({ modo: 'substituir', itens: base.slice(1) });
    expect(estadoItem(base, a, base[1].nome, k)).toBe('original');
  });
  it('começar do zero esvazia as listas todas (as escolhas ficam, para se encherem de opções)', () => {
    const s = catalogoDaCampanha(DND, comecarDoZero());
    expect([s.atributos, s.pericias, s.recursos, s.referencias].every((l) => l.length === 0)).toBe(true);
    expect(s.escolhas.map((e) => e.id)).toEqual(DND.escolhas.map((e) => e.id));
  });
});

describe('o catálogo fundido continua coerente em todos os sistemas', () => {
  it.each(SISTEMAS.map((s) => [s.id]))('%s com atributos e perícias escondidos', (id) => {
    const base = catalogoDe(id);
    const p: Personalizacao = {
      v: 1,
      atributos: base.atributos.length ? { modo: 'ajustar', esconder: [base.atributos[0].id] } : undefined,
      pericias: base.pericias.length ? { modo: 'ajustar', esconder: base.pericias.slice(0, 3).map((x) => x.nome), itens: [{ ...navegacao, atributo: base.atributos.at(-1)?.id ?? 'INT' }] } : undefined,
    };
    const s = catalogoDaCampanha(base, p);
    const ids = new Set(s.atributos.map((a) => a.id));
    const nomesP = new Set(s.pericias.map((x) => x.nome));
    for (const x of s.pericias) expect(ids.has(x.atributo)).toBe(true);
    for (const e of s.escolhas) for (const o of e.opcoes) {
      for (const n of [...(o.pericias ?? []), ...(o.escolherPericias?.de ?? [])]) expect(nomesP.has(n), `${o.nome}: ${n}`).toBe(true);
      for (const a of [...(o.aumentos ?? []), ...(o.salvaguardas ?? [])]) expect(ids.has(a)).toBe(true);
    }
    expect(problemasPersonalizacao(base, p)).toEqual([]);
  });
});

describe('linhas do editor', () => {
  const nomes = (l: { item: { nome: string } }[]) => l.map((x) => x.item.nome);
  it('herdada: o livro no lugar, alterados com o original, escondidos esbatidos e os novos no fim', () => {
    const [p0, p1] = DND.pericias;
    const a = { modo: 'ajustar' as const, itens: [{ ...p0, atributo: 'SAB' }, { nome: 'Navegar', atributo: 'SAB', descricao: '' }], esconder: [p1.nome] };
    const l = linhasDoEditor(DND.pericias, a, CHAVES.pericias);
    expect(l).toHaveLength(DND.pericias.length + 1);
    expect(l[0]).toMatchObject({ estado: 'alterado', original: p0, item: { atributo: 'SAB' } });
    expect(l[1]).toMatchObject({ estado: 'escondido', item: p1 });
    expect(l.at(-1)).toMatchObject({ estado: 'novo', item: { nome: 'Navegar' } });
  });
  it('substituída: só os itens da mesa, pela ordem dela', () => {
    const a = { modo: 'substituir' as const, itens: [{ nome: 'Navegar', atributo: 'SAB', descricao: '' }, DND.pericias[3]] };
    const l = linhasDoEditor(DND.pericias, a, CHAVES.pericias);
    expect(nomes(l)).toEqual(['Navegar', DND.pericias[3].nome]);
    expect(l.map((x) => x.estado)).toEqual(['novo', 'original']);
  });
  it('slug para chaves novas', () => {
    expect(slug('Caçador de Recompensas!')).toBe('cacador-de-recompensas');
    expect(slug('  ')).toBe('');
  });
});

describe('revisão do editor', () => {
  it('a ordem das chaves (o JSONB reordena-as) não conta como mudança', () => {
    const r = DND.recursos[0];
    const invertido = Object.fromEntries(Object.entries(r).reverse()) as typeof r;
    const l = linhasDoEditor(DND.recursos, { modo: 'substituir', itens: [invertido] }, CHAVES.recursos);
    expect(l[0].estado).toBe('original');
    expect(estadoItem(DND.recursos, { modo: 'ajustar', itens: [invertido] }, r.chave, CHAVES.recursos)).toBe('original');
    expect(iguais({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toBe(true);
  });
  it('começar do zero mantém as escolhas (as opções esvaziam-se secção a secção)', () => {
    expect(comecarDoZero().escolhas).toBeUndefined();
  });
  it('limites do guia e das opções viram problemas antes de guardar', () => {
    const muitas = Array.from({ length: LIMITES.guia + 1 }, (_, i) => `Frase ${i}`);
    expect(problemasPersonalizacao(DND, { v: 1, guia: { mestre: muitas } }).join(' ')).toMatch(/Para o mestre/);
    expect(problemasPersonalizacao(DND, { v: 1, guia: { mestre: ['x'.repeat(LIMITES.textoGuia + 1)] } }).length).toBe(1);
    const coc = catalogoDe('coc7');
    const e = coc.escolhas[0];
    if (e) {
      const o = { id: 'tudo', nome: 'Tudo', descricao: '', pericias: coc.pericias.slice(0, 21).map((p) => p.nome) };
      expect(problemasPersonalizacao(coc, { v: 1, opcoes: { [e.id]: { modo: 'ajustar', itens: [o] } } }).join(' ')).toMatch(/20 perícias/);
    }
  });
  it('chaves de recurso e de opção inválidas são problemas', () => {
    expect(problemasPersonalizacao(DND, { v: 1, recursos: { modo: 'ajustar', itens: [{ chave: 'pontos-de-esforco', nome: 'X', descricao: '' }] } }).length).toBe(1);
    expect(problemasPersonalizacao(DND, { v: 1, opcoes: { antecedente: { modo: 'ajustar', itens: [{ id: '', nome: '!!!', descricao: '', aumentos: ['FOR', 'DES', 'CON'] }] } } }).length).toBeGreaterThan(0);
  });
  it('chaveRecurso: só letras, até 14', () => {
    expect(chaveRecurso('Pontos de Esforço')).toBe('pontosdeesforc');
    expect(chaveRecurso('!!')).toBe('');
  });
  it('todos os catálogos passam nas regras do servidor (substituir qualquer lista não dá 400)', () => {
    for (const { id } of SISTEMAS) {
      const s = catalogoDe(id);
      for (const r of s.recursos) expect(r.chave, `${id} ${r.chave}`).toMatch(/^[a-z]{2,14}$/);
      for (const e of s.escolhas) for (const o of e.opcoes) {
        expect(o.id, `${id} ${o.id}`).toMatch(/^[a-z0-9-]{1,40}$/);
        expect((o.pericias ?? []).length).toBeLessThanOrEqual(20);
        for (const d of o.detalhes ?? []) expect(d.trim().length, `${id} ${o.id} detalhe vazio`).toBeGreaterThan(0);
      }
    }
  });
});
