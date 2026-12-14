import { describe, expect, it } from 'vitest';
import { haQuanto } from './tempo';

describe('haQuanto', () => {
  const agora = new Date('2026-12-14T18:00:00Z');
  it('diz agora, minutos, horas, ontem e dias', () => {
    expect(haQuanto('2026-12-14T17:59:40Z', agora)).toBe('agora');
    expect(haQuanto('2026-12-14T17:57:00Z', agora)).toBe('há 3 min');
    expect(haQuanto('2026-12-14T15:00:00Z', agora)).toBe('há 3 h');
    expect(haQuanto('2026-12-13T12:00:00Z', agora)).toBe('ontem');
    expect(haQuanto('2026-12-10T12:00:00Z', agora)).toBe('há 4 dias');
  });
  it('datas inválidas ficam vazias', () => {
    expect(haQuanto('xx', agora)).toBe('');
  });
});
