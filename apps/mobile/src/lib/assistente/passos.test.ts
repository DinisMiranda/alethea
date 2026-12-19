import { describe, expect, it } from 'vitest';
import { catalogoDe } from '../sistemas';
import { catalogoDaCampanha } from '../sistemas/personalizacao';
import { fichaDoRascunho, normalizarRascunho, novoRascunho, passosDe, periciasDoPasso, problemasDoPasso, type Rascunho } from './passos';

const ordem = (r: Partial<Rascunho> = {}): Rascunho => ({
  ...novoRascunho('ordem'), nome: 'Vex',
  escolhas: { origem: 'academico', classe: 'ocultista' },
  atributos: { AGI: 1, FOR: 0, INT: 3, PRE: 3, VIG: 2 },
  ...r,
});

describe('passosDe', () => {
  it('Ordem: identidade, origem, classe, atributos, perícias, recursos, resumo', () => {
    expect(passosDe('ordem').map((p) => p.id)).toEqual(['identidade', 'escolha:origem', 'escolha:classe', 'atributos', 'pericias', 'recursos', 'resumo']);
  });
  it('D&D tem aumentos depois dos atributos', () => {
    expect(passosDe('dnd5e').map((p) => p.id)).toEqual(
      ['identidade', 'escolha:especie', 'escolha:antecedente', 'escolha:classe', 'atributos', 'aumentos', 'pericias', 'recursos', 'resumo']);
  });
  it('Vampiro escolhe clã, predador e geração', () => {
    expect(passosDe('vtm5').map((p) => p.id).slice(1, 4)).toEqual(['escolha:cla', 'escolha:predador', 'escolha:geracao']);
  });
});

describe('periciasDoPasso', () => {
  it('Ordem ocultista: fixas da origem e da classe, 3 + INT à escolha', () => {
    const p = periciasDoPasso(ordem());
    expect(p.fixas.map((f) => f.nome)).toEqual(['Ciências', 'Investigação', 'Ocultismo', 'Vontade']);
    expect(p.fixas[0].de).toBe('da origem');
    expect(p.quantas).toBe(6);
    expect(p.pares).toEqual([]);
  });
  it('Ordem combatente: dois pares (Luta/Pontaria, Fortitude/Reflexos) e 1 + INT', () => {
    const p = periciasDoPasso(ordem({ escolhas: { origem: 'academico', classe: 'combatente' }, atributos: { AGI: 2, FOR: 3, INT: 0, PRE: 1, VIG: 3 } }));
    expect(p.pares).toEqual([['Luta', 'Pontaria'], ['Fortitude', 'Reflexos']]);
    expect(p.quantas).toBe(1);
  });
  it('Ordem: perícia repetida entre origem e classe dá mais uma à escolha', () => {
    const p = periciasDoPasso(ordem({ escolhas: { origem: 'religioso', classe: 'ocultista' } }));
    const nomes = p.fixas.map((f) => f.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    expect(p.quantas).toBe(7);
  });
  it('Ordem combatente: um par já coberto pela origem vira uma perícia à escolha', () => {
    const p = periciasDoPasso(ordem({ escolhas: { origem: 'lutador', classe: 'combatente' }, atributos: { AGI: 2, FOR: 3, INT: 0, PRE: 1, VIG: 3 } }));
    const fixas = p.fixas.map((f) => f.nome);
    expect(p.pares.every(([x, y]) => !fixas.includes(x) && !fixas.includes(y))).toBe(true);
    expect(p.quantas).toBe(1 + (2 - p.pares.length));
  });
  it('D&D: as do antecedente ficam fixas, a classe dá N de uma lista', () => {
    const r: Rascunho = { ...novoRascunho('dnd5e'), escolhas: { especie: 'humano', antecedente: 'criminoso', classe: 'ladino' } };
    const p = periciasDoPasso(r);
    expect(p.fixas.map((f) => f.nome)).toEqual(['Furtividade', 'Prestidigitação']);
    expect(p.quantas).toBe(4);
    expect(p.de).toContain('Acrobacia');
    expect(p.de).not.toContain('Furtividade');
  });
});

describe('problemasDoPasso', () => {
  it('identidade precisa de nome', () => {
    expect(problemasDoPasso({ ...ordem(), nome: ' ' }, 'identidade')).toEqual(['Dá um nome à personagem.']);
  });
  it('escolha sem opção', () => {
    expect(problemasDoPasso({ ...ordem(), escolhas: {} }, 'escolha:origem')).toEqual(['Escolhe uma origem.']);
  });
  it('atributos usam as regras do sistema', () => {
    expect(problemasDoPasso(ordem({ atributos: { AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 } }), 'atributos')).toEqual(['Ainda tens 4 pontos para gastar.']);
    expect(problemasDoPasso(ordem(), 'atributos')).toEqual([]);
  });
  it('perícias: conta as escolhidas e os pares', () => {
    expect(problemasDoPasso(ordem({ pericias: ['Atletismo'] }), 'pericias')).toEqual(['Escolhe mais 5 perícias.']);
    const combatente = ordem({ escolhas: { origem: 'academico', classe: 'combatente' }, atributos: { AGI: 2, FOR: 3, INT: 0, PRE: 1, VIG: 3 }, pericias: ['Atletismo'] });
    expect(problemasDoPasso(combatente, 'pericias')).toEqual(['Escolhe entre Luta e Pontaria.', 'Escolhe entre Fortitude e Reflexos.']);
    expect(problemasDoPasso({ ...combatente, pares: ['Luta', 'Reflexos'] }, 'pericias')).toEqual([]);
  });
  it('Vampiro: perícias pelo modelo', () => {
    const r: Rascunho = { ...novoRascunho('vtm5'), modelo: 'especialista', pontosPericias: { Atuação: 4 } };
    expect(problemasDoPasso(r, 'pericias')[0]).toMatch(/^No modelo Especialista/);
  });
});

describe('normalizarRascunho', () => {
  it('completa um rascunho antigo e recusa lixo', () => {
    const r = normalizarRascunho({ sistema: 'ordem', passo: -3, nome: 'X' });
    expect(r?.passo).toBe(0);
    expect(r?.pericias).toEqual([]);
    expect(r?.escolhas).toEqual({});
    expect(normalizarRascunho({ sistema: 'coc7', passo: 1 })).toBeNull();
    expect(normalizarRascunho('olá')).toBeNull();
  });
});

describe('fichaDoRascunho', () => {
  it('Ordem: perícias treinadas (+5) e recursos da classe', () => {
    const f = fichaDoRascunho(ordem({ pericias: ['Atualidades', 'Percepção', 'Intuição', 'Sobrevivência', 'Tecnologia', 'Medicina'] }));
    expect(f.origin).toBe('Acadêmico');
    expect(f.class).toBe('Ocultista');
    expect(f.resources).toEqual({ pv: { atual: 14, maximo: 14 }, pe: { atual: 7, maximo: 7 }, san: { atual: 20, maximo: 20 } });
    expect(f.skills).toHaveLength(10);
    expect(f.skills[0]).toEqual({ nome: 'Ciências', atributo: 'INT', bonus: 5, treinada: true });
  });
  it('D&D: aumentos aplicados, proficiência +2, PV do dado de vida', () => {
    const r: Rascunho = {
      ...novoRascunho('dnd5e'), nome: 'Maren', escolhas: { especie: 'humano', antecedente: 'criminoso', classe: 'ladino' },
      geracao: 'matriz', atributos: { FOR: 8, DES: 15, CON: 13, INT: 12, SAB: 10, CAR: 14 }, aumentos: { DES: 2, CON: 1 },
      pericias: ['Acrobacia', 'Enganação', 'Percepção', 'Atletismo'],
    };
    const f = fichaDoRascunho(r);
    expect(f.attributes.DES).toBe(17);
    expect(f.attributes.CON).toBe(14);
    expect(f.level).toBe(1);
    expect(f.resources.pv).toEqual({ atual: 10, maximo: 10 });
    expect(f.skills.find((s) => s.nome === 'Furtividade')).toEqual({ nome: 'Furtividade', atributo: 'DES', bonus: 2, treinada: true });
    expect(f.descricao).toContain('Humano');
  });
  it('D&D numa campanha personalizada: um antecedente da mesa dá as perícias dela, e o sistema continua D&D', () => {
    const s = catalogoDaCampanha(catalogoDe('dnd5e'), {
      v: 1,
      pericias: { modo: 'ajustar', itens: [{ nome: 'Navegação', atributo: 'SAB', descricao: '' }] },
      opcoes: { antecedente: { modo: 'ajustar', itens: [{ id: 'pirata', nome: 'Pirata', descricao: '', pericias: ['Navegação', 'Atletismo'], aumentos: ['FOR', 'DES', 'CON'] }] } },
    });
    const r: Rascunho = {
      ...novoRascunho('dnd5e'), nome: 'Maren', escolhas: { especie: 'humano', antecedente: 'pirata', classe: 'ladino' },
      geracao: 'matriz', atributos: { FOR: 8, DES: 15, CON: 13, INT: 12, SAB: 10, CAR: 14 }, aumentos: { DES: 2, CON: 1 },
      pericias: ['Acrobacia', 'Enganação', 'Percepção', 'Furtividade'],
    };
    expect(problemasDoPasso(r, 'escolha:antecedente', s)).toEqual([]);
    expect(periciasDoPasso(r, s).fixas.map((f) => f.nome)).toEqual(['Navegação', 'Atletismo']);
    const f = fichaDoRascunho(r, s);
    expect(f.system).toBe('D&D 5e');
    expect(f.origin).toBe('Pirata');
    expect(f.skills.find((x) => x.nome === 'Navegação')).toEqual({ nome: 'Navegação', atributo: 'SAB', bonus: 2, treinada: true });
    // Sem o catálogo da campanha, o antecedente não existe.
    expect(problemasDoPasso(r, 'escolha:antecedente')).not.toEqual([]);
  });
  it('recursos que a mesa acrescentou entram na ficha, além dos calculados', () => {
    const s = catalogoDaCampanha(catalogoDe('ordem'), { v: 1, recursos: { modo: 'ajustar', itens: [{ chave: 'fe', nome: 'Fé', descricao: '' }] } });
    const f = fichaDoRascunho(ordem(), s);
    expect(Object.keys(f.resources)).toEqual(['pv', 'pe', 'san', 'fe']);
    expect(f.resources.fe).toEqual({ atual: 10, maximo: 10 });
  });
  it('Vampiro: perícias com pontos, recursos pela geração', () => {
    const r: Rascunho = {
      ...novoRascunho('vtm5'), nome: 'Inês', escolhas: { cla: 'toreador', predador: 'sereia', geracao: 'neonato' },
      atributos: { FOR: 1, DES: 3, VIG: 2, CAR: 4, MAN: 3, AUT: 2, INT: 2, RAC: 3, DET: 2 }, pontosPericias: { Atuação: 3, Furtividade: 0 },
    };
    const f = fichaDoRascunho(r);
    expect(f.skills).toEqual([{ nome: 'Atuação', atributo: 'CAR', bonus: 3, treinada: true }]);
    expect(f.resources.vitalidade).toEqual({ atual: 5, maximo: 5 });
    expect(f.resources.potencia).toEqual({ atual: 1, maximo: 10 });
    expect(fichaDoRascunho({ ...r, escolhas: { ...r.escolhas, geracao: 'ancilla' } }).resources.humanidade).toEqual({ atual: 6, maximo: 10 });
  });
});
