import { describe, expect, it } from 'vitest';
import { campaignBody } from '../src/controllers/campaignController.js';

const campanha = (coverUrl) => ({ name: 'A Ordem do Véu', system: 'Ordem Paranormal', coverUrl });

describe('capa da campanha', () => {
  it('aceita a arte da app e endereços http(s)', () => {
    expect(campaignBody.safeParse(campanha('alethea://capas/floresta-sombria')).success).toBe(true);
    expect(campaignBody.safeParse(campanha('https://exemplo.pt/capa.jpg')).success).toBe(true);
  });
  it('recusa javascript:, data: e outros esquemas', () => {
    for (const u of ['javascript:alert(1)', 'data:image/png;base64,AA', 'ftp://x.pt/a']) {
      expect(campaignBody.safeParse(campanha(u)).success).toBe(false);
    }
  });
  it('recusa referências alethea mal formadas', () => {
    for (const u of ['alethea:foo', 'alethea://', 'alethea://capas/../x', 'alethea://outra/x']) {
      expect(campaignBody.safeParse(campanha(u)).success).toBe(false);
    }
  });
});
