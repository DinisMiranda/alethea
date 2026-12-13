import { describe, expect, it } from 'vitest';
import { notaDaUltimaSessao, porLer } from './home';
import type { Note } from './types';

const nota = (id: string, updatedAt: string, sessionId: string | null = null): Note =>
  ({ id, title: id, body: '', campaignId: 'k', createdAt: updatedAt, updatedAt, sessionId });

describe('notaDaUltimaSessao', () => {
  it('escolhe a nota mais recente que pertence a uma sessão', () => {
    const notas = [
      nota('a', '2026-12-01T10:00:00Z', 's1'),
      nota('b', '2026-12-10T10:00:00Z'),
      nota('c', '2026-12-05T10:00:00Z', 's2'),
    ];
    expect(notaDaUltimaSessao(notas)?.id).toBe('c');
  });
  it('sem notas de sessão não há destaque', () => {
    expect(notaDaUltimaSessao([nota('b', '2026-12-10T10:00:00Z')])).toBeNull();
    expect(notaDaUltimaSessao(undefined)).toBeNull();
  });
});

describe('porLer', () => {
  it('conta os avisos sem readAt', () => {
    expect(porLer([{ readAt: null }, { readAt: '2026-12-01' }, {}])).toBe(2);
    expect(porLer(undefined)).toBe(0);
  });
});
