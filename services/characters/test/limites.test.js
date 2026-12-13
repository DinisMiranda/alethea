import { describe, expect, it } from 'vitest';
import { schemas } from '../src/controllers/characterController.js';

describe('validação das perícias, rituais e armas', () => {
  it('o bónus tem limites', () => {
    expect(schemas.skills.safeParse({ nome: 'Luta', bonus: 9007199254740991 }).success).toBe(false);
    expect(schemas.skills.safeParse({ nome: 'Luta', bonus: 12 }).success).toBe(true);
  });
  it('textos de rituais e armas têm tamanho máximo', () => {
    expect(schemas.rituals.safeParse({ nome: 'x'.repeat(81) }).success).toBe(false);
    expect(schemas.weapons.safeParse({ nome: 'Faca', dano: 'x'.repeat(41) }).success).toBe(false);
  });
});
