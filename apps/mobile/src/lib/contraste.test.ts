import { themesContraste } from '@alethea/tokens';
import { describe, expect, it } from 'vitest';

/** Razão de contraste da WCAG 2 entre duas cores #RRGGBB. */
function razao(a: string, b: string) {
  const luz = (hex: string) => [1, 3, 5].reduce((soma, i, n) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return soma + [0.2126, 0.7152, 0.0722][n]! * (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0);
  const [x, y] = [luz(a), luz(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe.each(Object.entries(themesContraste))('alto contraste, tema %s', (_, t) => {
  const fundos = [t.superficie.fundo, t.superficie.cartao, t.superficie.campo];

  it('texto a 7:1 em todas as superfícies', () => {
    for (const cor of ['principal', 'secundario', 'marca', 'perigo', 'sucesso', 'aviso'] as const) {
      for (const f of fundos) expect(razao(t.texto[cor], f), `${cor} sobre ${f}`).toBeGreaterThanOrEqual(7);
    }
    expect(razao(t.texto.perigo, t.superficie.perigo)).toBeGreaterThanOrEqual(7);
    expect(razao(t.texto.sucesso, t.superficie.sucesso)).toBeGreaterThanOrEqual(7);
    expect(razao(t.texto.aviso, t.superficie.aviso)).toBeGreaterThanOrEqual(7);
  });

  it('texto dos botões e sobre as cores da marca a 7:1', () => {
    expect(razao(t.botao.primario.texto, t.botao.primario.fundo)).toBeGreaterThanOrEqual(7);
    expect(razao(t.botao.perigo.texto, t.botao.perigo.fundo)).toBeGreaterThanOrEqual(7);
    expect(razao(t.texto.sobreMarca, t.superficie.marca)).toBeGreaterThanOrEqual(7);
    expect(razao(t.texto.sobreDestaque, t.superficie.destaque)).toBeGreaterThanOrEqual(7);
  });

  it('linhas e foco a 3:1', () => {
    for (const cor of [t.borda.subtil, t.borda.marca, t.borda.foco]) for (const f of fundos) expect(razao(cor, f)).toBeGreaterThanOrEqual(3);
  });
});
