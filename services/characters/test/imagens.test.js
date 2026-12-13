import { describe, expect, it } from 'vitest';
import { characterBody } from '../src/controllers/characterController.js';

const ficha = (avatarUrl) => ({ name: 'Vex', system: 'Ordem Paranormal', avatarUrl });

describe('retrato da personagem', () => {
  it('aceita a arte da app e endereços http(s)', () => {
    expect(characterBody.safeParse(ficha('alethea://retratos/ocultista')).success).toBe(true);
    expect(characterBody.safeParse(ficha('https://exemplo.pt/vex.webp')).success).toBe(true);
  });
  it('recusa javascript:, data: e outros esquemas', () => {
    for (const u of ['javascript:alert(1)', 'data:image/png;base64,AA', 'file:///etc/passwd', 'x'.repeat(10)]) {
      expect(characterBody.safeParse(ficha(u)).success).toBe(false);
    }
  });
  it('recusa endereços enormes', () => {
    expect(characterBody.safeParse(ficha(`https://x.pt/${'a'.repeat(600)}`)).success).toBe(false);
  });
  it('recusa referências alethea mal formadas', () => {
    for (const u of ['alethea:foo', 'alethea://', 'alethea://capas/../x', 'alethea://outra/x']) {
      expect(characterBody.safeParse(ficha(u)).success).toBe(false);
    }
  });
});
