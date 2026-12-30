import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
const { estado } = await import('./estadoAcessivel');

describe('estado acessível', () => {
  it('diz o desligado, e não só o ligado', () => expect(estado({ checked: false })).toEqual({ 'aria-checked': false }));
  it('sem estado, não acrescenta nada', () => {
    expect(estado(undefined)).toEqual({});
    expect(estado({ disabled: false, busy: undefined })).toEqual({});
  });
  it('um botão premido é aria-pressed na web e selecionado no telemóvel', () => {
    expect(estado({ premido: true }, true)).toEqual({ 'aria-pressed': true });
    expect(estado({ premido: true }, false)).toEqual({ 'aria-selected': true });
  });
});
