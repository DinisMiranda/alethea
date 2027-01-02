import { describe, expect, it } from 'vitest';
import { updateSchema } from '../src/controllers/authController.js';

const ok = (preferences) => updateSchema.safeParse({ preferences });

describe('preferências do perfil (Drafts3)', () => {
  it('aceita o tema automático, a bio e o papel na mesa', () => {
    const r = ok({ tema: 'automatico', bio: 'Mestre às sextas.', papelMesa: 'ambos' });
    expect(r.success).toBe(true);
  });

  it('recusa uma bio com mais de 280 caracteres e um papel desconhecido', () => {
    expect(ok({ bio: 'a'.repeat(281) }).success).toBe(false);
    expect(ok({ papelMesa: 'espectador' }).success).toBe(false);
  });

  it('aceita as preferências de notificações e de acessibilidade', () => {
    const r = ok({
      notificacoes: { lembreteAtivo: true, lembrete: '1d', convites: false, sessoes: true },
      acessibilidade: { reduzirAnimacoes: true, negrito: false, vibrarDados: true, altoContraste: true },
    });
    expect(r.success).toBe(true);
    expect(ok({ notificacoes: { sessoes: true, lembreteAtivo: true, lembrete: '3h', convites: true } }).success).toBe(false);
  });

  it('recusa subobjetos parciais, que apagariam os outros campos na junção rasa', () => {
    expect(ok({ notificacoes: { convites: false } }).success).toBe(false);
    expect(ok({ acessibilidade: { negrito: true } }).success).toBe(false);
  });

  it('deixa cair chaves desconhecidas em vez de as guardar', () => {
    const r = ok({ tema: 'escuro', admin: true });
    expect(r.success).toBe(true);
    expect(r.data.preferences).not.toHaveProperty('admin');
  });

  it('limita a lista de sistemas', () => {
    expect(ok({ sistemas: Array.from({ length: 31 }, (_, i) => `S${i}`) }).success).toBe(false);
    expect(ok({ sistemas: ['x'.repeat(41)] }).success).toBe(false);
  });

  it('o avatar é um retrato da arte da app ou um endereço https', () => {
    expect(ok({ avatar: 'alethea://retratos/ocultista' }).success).toBe(true);
    expect(ok({ avatar: 'https://exemplo.pt/eu.webp' }).success).toBe(true);
    for (const u of ['javascript:alert(1)', 'data:image/png;base64,AA', 'alethea://capas/../x']) expect(ok({ avatar: u }).success).toBe(false);
  });
});
