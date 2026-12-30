import { describe, expect, it } from 'vitest';
import type { Character, Roll } from '../types';
import { aplicarPendentes, juntarLancamentos, juntarPendente, recusaDefinitiva, type Pendente } from './fila';

const ficha: Character = { id: 'c1', name: 'Arthur', system: 'Ordem Paranormal', attributes: {}, resources: { pv: { atual: 20, maximo: 24 } }, skills: [], rituals: [], weapons: [] };
const p = (id: string, atual: number, chave = 'pv', characterId = 'c1'): Pendente => ({ id, characterId, chave, atual });

describe('fila', () => {
  it('guarda só a última alteração de cada recurso', () => {
    const fila = [p('1', 10), p('2', 5, 'pe'), p('3', 8)].reduce(juntarPendente, [] as Pendente[]);
    expect(fila.map((x) => x.id)).toEqual(['2', '3']);
  });
  it('mostra o valor por enviar, dentro dos limites, sem mexer na ficha original', () => {
    expect(aplicarPendentes(ficha, [p('1', 99)]).resources?.pv?.atual).toBe(24);
    expect(ficha.resources?.pv?.atual).toBe(20);
  });
  it('ignora outras fichas e recursos que já não existem', () => {
    expect(aplicarPendentes(ficha, [p('1', 1, 'pv', 'c2'), p('2', 1, 'san')])).toBe(ficha);
  });
  it('só desiste quando o servidor recusa de vez', () => {
    expect([400, 403, 404].every(recusaDefinitiva)).toBe(true);
    expect([0, 401, 429, 500, 503].some(recusaDefinitiva)).toBe(false);
  });
  it('junta os lançamentos locais ao histórico por data', () => {
    const r = (id: string, createdAt: string) => ({ id, createdAt }) as Roll;
    expect(juntarLancamentos(undefined, [])).toBeUndefined();
    expect(juntarLancamentos([r('a', '2027-01-02T10:00:00+00:00'), r('b', '2027-01-01T10:00:00+00:00')], [r('l', '2027-01-01T20:00:00.000Z')])?.map((x) => x.id)).toEqual(['a', 'l', 'b']);
  });
});
