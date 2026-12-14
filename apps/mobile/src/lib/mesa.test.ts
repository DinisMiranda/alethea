import { beforeEach, describe, expect, it } from 'vitest';
import { useMesa } from './mesa';

const contexto = { characterId: 'c1', nome: 'Vex', campaignId: 'k1', pericias: [{ nome: 'Ocultismo', atributo: 'INT' }] };

describe('estado da mesa', () => {
  beforeEach(() => useMesa.setState({ menuDadosAberto: false, contextoTeste: null }));

  it('abre e fecha o menu dos dados', () => {
    useMesa.getState().abrirDados();
    expect(useMesa.getState().menuDadosAberto).toBe(true);
    useMesa.getState().fecharDados();
    expect(useMesa.getState().menuDadosAberto).toBe(false);
  });

  it('a ficha regista e limpa o contexto do teste de perícia', () => {
    useMesa.getState().definirContexto(contexto);
    expect(useMesa.getState().contextoTeste?.nome).toBe('Vex');
    useMesa.getState().limparContexto('c1');
    expect(useMesa.getState().contextoTeste).toBeNull();
  });

  it('limpar com outra ficha não apaga o contexto atual', () => {
    useMesa.getState().definirContexto(contexto);
    useMesa.getState().limparContexto('c2');
    expect(useMesa.getState().contextoTeste?.characterId).toBe('c1');
  });
});

describe('pedidos à mesa dos Dados', () => {
  beforeEach(() => useMesa.setState({ testeMesa: null, lancarAoAbrir: null }));

  it('lançar uma expressão tira o teste da ficha e deixa um pedido', () => {
    useMesa.getState().testarNaMesa({ titulo: 't', resumo: 'r', body: {}, plano: [] });
    useMesa.getState().lancarExpressao('1d20');
    const { testeMesa, lancarAoAbrir } = useMesa.getState();
    expect(testeMesa).toBeNull();
    expect(lancarAoAbrir?.expressao).toBe('1d20');
  });

  it('consumir só apaga o próprio pedido (um mais novo fica)', () => {
    useMesa.setState({ lancarAoAbrir: { id: 2, expressao: '1d6' } });
    useMesa.getState().consumirLancamento(1);
    expect(useMesa.getState().lancarAoAbrir?.id).toBe(2);
    useMesa.getState().consumirLancamento(2);
    expect(useMesa.getState().lancarAoAbrir).toBeNull();
  });
});
