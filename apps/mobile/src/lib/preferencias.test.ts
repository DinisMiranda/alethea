import { describe, expect, it } from 'vitest';
import { ACESSIBILIDADE_PADRAO, ESCALAS, NOTIFICACOES_PADRAO, escalaValida, juntarAcessibilidade, juntarNotificacoes, temaEfetivo } from './preferencias';

describe('temaEfetivo', () => {
  it('claro e escuro mandam; automático segue o sistema', () => {
    expect(temaEfetivo('claro', 'dark')).toBe('claro');
    expect(temaEfetivo('escuro', 'light')).toBe('escuro');
    expect(temaEfetivo('automatico', 'light')).toBe('claro');
    expect(temaEfetivo('automatico', 'dark')).toBe('escuro');
  });
  it('sem preferência ou sem esquema do sistema, escuro (o padrão da Alethea)', () => {
    expect(temaEfetivo(undefined, 'light')).toBe('escuro');
    expect(temaEfetivo('automatico', null)).toBe('escuro');
  });
});

describe('escalaValida', () => {
  it('encaixa na paragem mais próxima entre 1 e 1,3', () => {
    expect(ESCALAS).toEqual([1, 1.1, 1.2, 1.3]);
    expect(escalaValida(1.14)).toBe(1.1);
    expect(escalaValida(5)).toBe(1.3);
    expect(escalaValida(0.2)).toBe(1);
    expect(escalaValida(undefined)).toBe(1);
    expect(escalaValida(Number.NaN)).toBe(1);
  });
});

describe('junções (o servidor junta à superfície: os subobjetos vão sempre inteiros)', () => {
  it('notificações: parte dos valores atuais ou dos padrões', () => {
    expect(juntarNotificacoes(undefined, { convites: false })).toEqual({ ...NOTIFICACOES_PADRAO, convites: false });
    expect(juntarNotificacoes({ ...NOTIFICACOES_PADRAO, lembrete: '1d' }, { sessoes: false })).toEqual({ ...NOTIFICACOES_PADRAO, lembrete: '1d', sessoes: false });
  });
  it('acessibilidade: idem', () => {
    expect(juntarAcessibilidade(undefined, { negrito: true })).toEqual({ ...ACESSIBILIDADE_PADRAO, negrito: true });
  });
});
