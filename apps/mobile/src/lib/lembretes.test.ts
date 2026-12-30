import { describe, expect, it } from 'vitest';
import { assinatura, diferenca, lembretesDe } from './lembretes';
import type { Session } from './types';

const agora = new Date('2027-01-10T12:00:00Z');
const s = (id: string, scheduledAt: string, status?: 'presente' | 'ausente'): Session =>
  ({ id, campaignId: 'k', title: 'Sessão 3', scheduledAt, attendance: status ? [{ userId: 'eu', status }] : [] });
const mesa = (sessoes: Session[], status: 'ativa' | 'pausada' = 'ativa') => [{ campanha: { id: 'k', name: 'Farol', status }, sessoes }];
const de = (m: ReturnType<typeof mesa>, p = {}) => lembretesDe(m, 'eu', p, agora, 'UTC');

describe('lembretes', () => {
  it('avisa 1 hora antes por omissão, ou 1 dia antes', () => {
    const m = mesa([s('a', '2027-01-12T21:00:00.000Z')]);
    expect(de(m)).toEqual([{ id: 'sessao-a', em: Date.parse('2027-01-12T20:00:00Z'), titulo: 'Farol', corpo: 'Sessão 3 começa daqui a 1 hora, às 21:00.', url: '/campanhas/k' }]);
    expect(de(m, { lembrete: '1d' })[0]).toMatchObject({ em: Date.parse('2027-01-11T21:00:00Z'), corpo: 'Sessão 3 é amanhã, às 21:00.' });
  });
  it('não avisa quem não vai, campanhas paradas, nem fora de horas', () => {
    expect(de(mesa([s('a', '2027-01-12T21:00:00Z', 'ausente')]))).toEqual([]);
    expect(de(mesa([s('a', '2027-01-12T21:00:00Z')], 'pausada'))).toEqual([]);
    expect(de(mesa([s('a', '2027-01-10T12:30:00Z')]))).toEqual([]);
    expect(de(mesa([s('a', '2027-01-12T21:00:00Z')]), { lembreteAtivo: false })).toEqual([]);
  });
  it('só mexe no que mudou e deixa as outras notificações em paz', () => {
    const [a, b] = de(mesa([s('a', '2027-01-12T21:00:00Z'), s('b', '2027-01-13T21:00:00Z')]));
    const r = diferenca([{ id: a.id, assinatura: assinatura(a) }, { id: b.id, assinatura: 'antiga' }, { id: 'sessao-x', assinatura: '' }, { id: 'outra', assinatura: '' }], [a, b]);
    expect(r).toEqual({ cancelar: ['sessao-b', 'sessao-x'], agendar: [b] });
  });
});
