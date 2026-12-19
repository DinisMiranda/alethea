import { describe, expect, it, vi } from 'vitest';
import { LIMITES, personalizacaoBody } from '../src/controllers/personalizacao.js';
import { createCampaignService } from '../src/services/campaignService.js';

const valida = (p) => personalizacaoBody.safeParse(p);
const pericia = (nome) => ({ nome, atributo: 'SAB', descricao: '' });

describe('personalização: formato', () => {
  it('aceita a versão 1 vazia, um ajuste e uma lista substituída por nada', () => {
    expect(valida({ v: 1 }).success).toBe(true);
    expect(valida({ v: 1, pericias: { modo: 'ajustar', itens: [pericia('Navegação')], esconder: ['Arcanismo'] } }).success).toBe(true);
    expect(valida({ v: 1, recursos: { modo: 'substituir', itens: [] } }).success).toBe(true);
    expect(valida({ v: 1, opcoes: { antecedente: { modo: 'ajustar', esconder: ['soldado'] } } }).success).toBe(true);
  });

  it('recusa outra versão e modos que não conhece', () => {
    expect(valida({ v: 2 }).success).toBe(false);
    expect(valida({}).success).toBe(false);
    expect(valida({ v: 1, pericias: { modo: 'apagar' } }).success).toBe(false);
    expect(valida({ v: 1, pericias: { modo: 'substituir' } }).success).toBe(false);
  });

  it('recusa chaves perigosas ou fora do formato', () => {
    for (const mau of ['__proto__', 'constructor', 'a.b', '$x', 'A']) {
      expect(valida({ v: 1, opcoes: { [mau]: { modo: 'ajustar' } } }).success, mau).toBe(false);
    }
    expect(valida({ v: 1, opcoes: JSON.parse('{"__proto__": {"modo": "ajustar"}}') }).success).toBe(false);
    expect(valida({ v: 1, recursos: { modo: 'ajustar', itens: [{ chave: 'PV', nome: 'PV', descricao: '' }] } }).success).toBe(false);
    expect(valida({ v: 1, atributos: { modo: 'ajustar', itens: [{ id: 'força', nome: 'Força', descricao: '' }] } }).success).toBe(false);
  });

  it('respeita os limites de número e de tamanho', () => {
    const recursos = Array.from({ length: LIMITES.recursos + 1 }, (_, i) => ({ chave: `r${'abcdefghij'[i]}x`, nome: 'R', descricao: '' }));
    expect(valida({ v: 1, recursos: { modo: 'substituir', itens: recursos } }).success).toBe(false);
    const pericias = Array.from({ length: LIMITES.pericias + 1 }, (_, i) => pericia(`P${i}`));
    expect(valida({ v: 1, pericias: { modo: 'substituir', itens: pericias } }).success).toBe(false);
    expect(valida({ v: 1, notas: 'x'.repeat(LIMITES.notas + 1) }).success).toBe(false);
    expect(valida({ v: 1, guia: { resumo: 'x'.repeat(601) } }).success).toBe(false);
  });

  it('recusa o documento acima de 64 KB', () => {
    const grande = Array.from({ length: 80 }, (_, i) => ({ nome: `P${i}`, atributo: 'SAB', descricao: 'x'.repeat(900) }));
    const r = valida({ v: 1, pericias: { modo: 'substituir', itens: grande } });
    expect(r.success).toBe(false);
  });

  it('recusa nomes reservados, caracteres invisíveis e opções que não são um objeto', () => {
    expect(valida({ v: 1, pericias: { modo: 'ajustar', itens: [pericia('__proto__')] } }).success).toBe(false);
    expect(valida({ v: 1, pericias: { modo: 'ajustar', esconder: ['constructor'] } }).success).toBe(false);
    expect(valida({ v: 1, pericias: { modo: 'ajustar', itens: [pericia('Furti\u200Bvidade')] } }).success).toBe(false);
    expect(valida({ v: 1, titulo: 'abc\u202Edef' }).success).toBe(false);
    expect(valida({ v: 1, notas: 'Linha 1\nLinha 2' }).success).toBe(true);
    expect(valida({ v: 1, opcoes: [] }).success).toBe(false);
  });

  it('recusa itens repetidos na mesma lista', () => {
    expect(valida({ v: 1, pericias: { modo: 'ajustar', itens: [pericia('Furtividade'), pericia('furtividade')] } }).success).toBe(false);
  });

  it('deita fora o que não se pode personalizar (a resolução dos testes é do servidor)', () => {
    const r = valida({ v: 1, resolucao: { modo: 'd100' }, dadoBase: 'd100', id: 'coc7', nome: 'Outro', licenca: {}, assistente: true, titulo: 'Mesa da Rita' });
    expect(r.success).toBe(true);
    expect(r.data).toEqual({ v: 1, titulo: 'Mesa da Rita' });
  });
});

function montar({ personalizada = false } = {}) {
  const camp = { id: 'c1', ownerId: 'rita', system: 'D&D 5e', personalizada };
  const papeis = { rita: 'mestre', tiago: 'jogador' };
  const campaigns = {
    findById: async (id) => (id === 'c1' ? camp : null),
    getRole: async (_c, u) => papeis[u] ?? null,
    update: vi.fn(async (id, d) => ({ ...camp, ...d })),
    getPersonalizacao: vi.fn(async () => ({ personalizacao: { v: 1 }, atualizadaEm: null })),
    setPersonalizacao: vi.fn(async (_id, p) => ({ personalizacao: p, atualizadaEm: '2026-12-19T10:00:00Z' })),
    clearPersonalizacao: vi.fn(async () => {}),
  };
  return { s: createCampaignService({ campaigns, sessions: {}, notes: {}, events: { publish: vi.fn() } }), campaigns };
}

describe('personalização: permissões', () => {
  it('qualquer membro a lê; quem não é membro não', async () => {
    const { s } = montar();
    await expect(s.getPersonalizacao('c1', 'tiago')).resolves.toMatchObject({ personalizacao: { v: 1 } });
    await expect(s.getPersonalizacao('c1', 'rita')).resolves.toBeTruthy();
    await expect(s.getPersonalizacao('c1', 'ze')).rejects.toMatchObject({ status: 403 });
    await expect(s.getPersonalizacao('nada', 'rita')).rejects.toMatchObject({ status: 404 });
  });

  it('só o mestre a guarda e a repõe', async () => {
    const { s, campaigns } = montar();
    await expect(s.setPersonalizacao('c1', 'tiago', { v: 1 })).rejects.toMatchObject({ status: 403 });
    await expect(s.reporPersonalizacao('c1', 'tiago')).rejects.toMatchObject({ status: 403 });
    await expect(s.setPersonalizacao('c1', 'ze', { v: 1 })).rejects.toMatchObject({ status: 403 });
    expect(campaigns.setPersonalizacao).not.toHaveBeenCalled();
    await expect(s.setPersonalizacao('c1', 'rita', { v: 1, titulo: 'X' })).resolves.toMatchObject({ personalizacao: { titulo: 'X' } });
    await s.reporPersonalizacao('c1', 'rita');
    expect(campaigns.clearPersonalizacao).toHaveBeenCalledWith('c1');
  });

  it('gravar uma personalização vazia é o mesmo que repor', async () => {
    const { s, campaigns } = montar();
    await expect(s.setPersonalizacao('c1', 'rita', { v: 1, titulo: '' })).resolves.toEqual({ personalizacao: null, atualizadaEm: null });
    expect(campaigns.setPersonalizacao).not.toHaveBeenCalled();
    expect(campaigns.clearPersonalizacao).toHaveBeenCalledWith('c1');
  });

  it('com personalização, o sistema da campanha não muda (409)', async () => {
    const { s, campaigns } = montar({ personalizada: true });
    await expect(s.update('c1', 'rita', { system: 'Pathfinder 2e' })).rejects.toMatchObject({ status: 409 });
    expect(campaigns.update).not.toHaveBeenCalled();
    await expect(s.update('c1', 'rita', { system: 'd&d 5e ' })).resolves.toBeTruthy();
    await expect(s.update('c1', 'rita', { name: 'Outro nome' })).resolves.toBeTruthy();
  });

  it('se a base de dados recusar a mudança (personalização gravada entretanto), também é 409', async () => {
    const { s, campaigns } = montar();
    campaigns.update.mockResolvedValueOnce(null);
    await expect(s.update('c1', 'rita', { system: 'Pathfinder 2e' })).rejects.toMatchObject({ status: 409 });
  });

  it('sem personalização, o sistema muda à vontade', async () => {
    const { s } = montar();
    await expect(s.update('c1', 'rita', { system: 'Pathfinder 2e' })).resolves.toMatchObject({ system: 'Pathfinder 2e' });
  });
});
