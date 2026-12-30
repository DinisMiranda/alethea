import { describe, expect, it } from 'vitest';
import { registosDe, sessoesDoDiario, ultimoResumo } from './diario';
import type { Registo } from './types';

const agora = new Date('2026-12-15T12:00:00Z');
const s = (id: string, scheduledAt: string, resumo?: string) => ({ id, campaignId: 'k', title: id, scheduledAt, createdAt: scheduledAt, resumo });
const lista = [s('c', '2026-12-20T21:00:00Z'), s('a', '2026-12-01T21:00:00Z', 'Chegaram à vila.'), s('b', '2026-12-08T21:00:00Z', '  ')];

describe('diário', () => {
  it('mostra as sessões passadas, da mais recente para a mais antiga, e guarda o número de ordem', () => {
    expect(sessoesDoDiario(lista, agora).map((x) => [x.sessao.id, x.numero, x.resumo])).toEqual([['b', 2, ''], ['a', 1, 'Chegaram à vila.']]);
  });
  it('uma sessão por acontecer só aparece se já tiver resumo', () => {
    expect(sessoesDoDiario([s('d', '2026-12-20T21:00:00Z', 'Jogámos mais cedo.')], agora)).toHaveLength(1);
  });
  it('o último resumo salta as sessões por escrever', () => {
    expect(ultimoResumo(lista, agora)?.sessao.id).toBe('a');
    expect(ultimoResumo([], agora)).toBeUndefined();
  });
  it('separa NPCs e locais', () => {
    const r = (id: string, tipo: Registo['tipo']): Registo => ({ id, campaignId: 'k', tipo, nome: id, descricao: '', visivel: true });
    expect(registosDe([r('x', 'npc'), r('y', 'local')], 'local').map((x) => x.id)).toEqual(['y']);
    expect(registosDe(undefined, 'npc')).toEqual([]);
  });
});
