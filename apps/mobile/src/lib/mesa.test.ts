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
