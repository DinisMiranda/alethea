import { describe, expect, it } from 'vitest';
import { dataHoraDe, estadoFichas, itensSessaoZero, minhaPresenca, progressoSessaoZero, proximaSessao, quando } from './campanha';
import { catalogoDe } from './sistemas';
import type { Character, Member, Session } from './types';

const dnd = catalogoDe('dnd5e');

describe('sessão zero', () => {
  it('junta os itens do sistema a Tom, Limites e Frequência, com ids estáveis e até 40 caracteres', () => {
    const itens = itensSessaoZero(dnd);
    expect(itens).toHaveLength(dnd.guia.sessaoZero.length + 3);
    expect(itens.slice(-3).map((i) => i.id)).toEqual(['tom', 'limites', 'frequencia']);
    expect(itens.slice(-3).map((i) => i.campo)).toEqual(['tom', 'limites', 'frequencia']);
    for (const i of itens) expect(i.id).toMatch(/^[a-z0-9-]{1,40}$/);
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    expect(itensSessaoZero(dnd)[0].id).toBe(itens[0].id);
  });
  it('conta só os feitos que ainda existem na lista', () => {
    const itens = itensSessaoZero(dnd);
    expect(progressoSessaoZero(itens, { feitos: [itens[0].id, 'tom', 'item-antigo'] })).toEqual({ feitos: 2, total: itens.length });
    expect(progressoSessaoZero(itens, undefined)).toEqual({ feitos: 0, total: itens.length });
  });
});

const s = (id: string, scheduledAt: string, attendance: Session['attendance'] = []): Session => ({ id, campaignId: 'c', title: id, scheduledAt, attendance });

describe('próxima sessão', () => {
  const agora = new Date('2026-12-13T12:00:00Z');
  it('escolhe a primeira que ainda não acabou (uma sessão a decorrer conta durante 6 h)', () => {
    const lista = [s('antiga', '2026-12-01T21:00:00Z'), s('hoje', '2026-12-13T08:00:00Z'), s('sexta', '2026-12-19T21:00:00Z')];
    expect(proximaSessao(lista, agora)?.id).toBe('hoje');
    expect(proximaSessao(lista, new Date('2026-12-13T15:00:00Z'))?.id).toBe('sexta');
    expect(proximaSessao([s('antiga', '2026-12-01T21:00:00Z')], agora)).toBeUndefined();
  });
  it('diz a minha presença', () => {
    const sessao = s('x', '2026-12-19T21:00:00Z', [{ userId: 'u1', status: 'presente' }, { userId: 'u2', status: 'ausente' }]);
    expect(minhaPresenca(sessao, 'u1')).toBe('presente');
    expect(minhaPresenca(sessao, 'u2')).toBe('ausente');
    expect(minhaPresenca(sessao, 'u3')).toBeNull();
  });
  it('escreve a data por extenso e quantos dias faltam', () => {
    const q = quando('2026-12-18T21:00:00Z', agora, 'UTC');
    expect(q.dia).toBe('Sexta, 18 de dezembro');
    expect(q.hora).toBe('21:00');
    expect(q.falta).toBe('daqui a 5 dias');
    expect(quando('2026-12-13T21:00:00Z', agora, 'UTC').falta).toBe('hoje');
    expect(quando('2026-12-14T21:00:00Z', agora, 'UTC').falta).toBe('amanhã');
    expect(quando('2026-12-19T21:00:00Z', agora, 'UTC').curto).toBe('Sáb 19');
  });
});

describe('fichas da mesa', () => {
  const m = (userId: string, role: Member['role']): Member => ({ userId, username: userId, role, joinedAt: '' });
  const ficha = (id: string, ownerId: string): Character => ({ id, ownerId, name: id, system: 'D&D 5e', attributes: {} } as Character);
  it('conta os jogadores com ficha e não conta o mestre', () => {
    const r = estadoFichas([m('mestre', 'mestre'), m('a', 'jogador'), m('b', 'jogador')], [ficha('f1', 'a'), ficha('f2', 'mestre')]);
    expect(r.prontas).toBe(1);
    expect(r.total).toBe(2);
    expect(r.de('a')?.id).toBe('f1');
    expect(r.de('b')).toBeUndefined();
  });
});

describe('agendar: dia e hora escritos à mão', () => {
  const agora = new Date(2026, 11, 13, 12, 0);
  it('aceita DD/MM (este ano ou o próximo) e HH:MM, na hora local', () => {
    expect(dataHoraDe('19/12', '21:00', agora)).toBe(new Date(2026, 11, 19, 21, 0).toISOString());
    expect(dataHoraDe('3/1', '9:30', agora)).toBe(new Date(2027, 0, 3, 9, 30).toISOString());
    expect(dataHoraDe('19/12/2027', '21h', agora)).toBe(new Date(2027, 11, 19, 21, 0).toISOString());
  });
  it('recusa datas inválidas ou já passadas', () => {
    expect(dataHoraDe('31/02', '21:00', agora)).toBeNull();
    expect(dataHoraDe('19-12', '21:00', agora)).toBeNull();
    expect(dataHoraDe('19/12', '25:00', agora)).toBeNull();
    expect(dataHoraDe('13/12/2026', '10:00', agora)).toBeNull();
  });
});
