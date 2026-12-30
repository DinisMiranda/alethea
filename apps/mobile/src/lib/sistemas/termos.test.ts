import { describe, expect, it } from 'vitest';
import { catalogoDe } from './index';
import { explicarTeste, procurarTermos, termosDoSistema } from './termos';

const ordem = catalogoDe('ordem');
const nomes = (g: ReturnType<typeof termosDoSistema>) => g.flatMap((x) => x.termos.map((t) => t.nome));

describe('termosDoSistema', () => {
  it('junta os termos gerais aos do catálogo, sem grupos vazios nem termos sem explicação', () => {
    for (const id of ['dnd5e', 'ordem', 'pf2e', 'coc7', 'vtm5', 't20', 'proprio'] as const) {
      const grupos = termosDoSistema(catalogoDe(id));
      expect(grupos[0].titulo).toBe('Para começar');
      expect(grupos.every((g) => g.termos.length > 0 && g.termos.every((t) => t.descricao))).toBe(true);
    }
    expect(nomes(termosDoSistema(ordem))).toEqual(expect.arrayContaining(['Mestre', 'Presença', 'Sanidade', 'Origem', 'Dificuldade do teste']));
  });
  it('só fala de CD ou DT nos sistemas que a têm', () => {
    expect(nomes(termosDoSistema(catalogoDe('coc7')))).not.toContain('Classe de Dificuldade');
    expect(nomes(termosDoSistema(catalogoDe('dnd5e')))).toContain('Classe de Dificuldade');
  });
});

describe('procurarTermos', () => {
  const grupos = termosDoSistema(ordem);
  it('ignora acentos e maiúsculas e encontra pela sigla', () => {
    expect(nomes(procurarTermos(grupos, 'PRESENCA'))).toContain('Presença');
    expect(nomes(procurarTermos(grupos, 'vig'))).toContain('Vigor');
  });
  it('sem texto devolve tudo; sem resultados devolve vazio', () => {
    expect(procurarTermos(grupos, '  ')).toEqual(grupos);
    expect(procurarTermos(grupos, 'xyzxyz')).toEqual([]);
  });
});

describe('explicarTeste', () => {
  it('explica a perícia e o atributo', () => {
    const p = ordem.pericias[0];
    expect(explicarTeste(ordem, 'AGI', p.nome.toUpperCase())).toBe(`${p.descricao} Agilidade: Coordenação, reflexos e destreza.`);
  });
  it('não inventa nada para o que o catálogo não conhece', () => {
    expect(explicarTeste(ordem, 'XYZ', 'Culinária')).toBe('');
  });
});
