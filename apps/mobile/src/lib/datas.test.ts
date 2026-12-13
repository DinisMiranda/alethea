import { describe, expect, it } from 'vitest';
import { dataCurta } from './datas';

describe('dataCurta', () => {
  it('mostra dia e mês abreviado em português', () => {
    expect(dataCurta('2026-12-05T21:00:00')).toBe('5 dez');
    expect(dataCurta('2026-01-31T10:00:00')).toBe('31 jan');
  });
  it('não rebenta com datas inválidas', () => {
    expect(dataCurta('ontem')).toBe('');
  });
});
