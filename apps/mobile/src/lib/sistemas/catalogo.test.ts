import { describe, expect, it } from 'vitest';
import { catalogoDe, SISTEMAS } from './index';
import type { Sistema } from './tipos';

const catalogos = SISTEMAS.map((s) => catalogoDe(s.id)).filter((c): c is Sistema => !!c);

describe.each(catalogos.map((c) => [c.nome, c] as const))('catálogo de %s', (_nome, c) => {
  it('tem licença, guia e sessão zero preenchidos', () => {
    expect(c.licenca.texto.length).toBeGreaterThan(20);
    expect(c.guia.comoJogar.length).toBeGreaterThan(0);
    expect(c.guia.sessaoZero.length).toBeGreaterThan(0);
  });
  it('cada perícia usa um atributo que existe e os nomes não se repetem', () => {
    const atributos = new Set(c.atributos.map((a) => a.id));
    for (const p of c.pericias) expect(atributos.has(p.atributo), p.nome).toBe(true);
    expect(new Set(c.pericias.map((p) => p.nome)).size).toBe(c.pericias.length);
  });
  it('as perícias dadas pelas escolhas existem', () => {
    const nomes = new Set(c.pericias.map((p) => p.nome));
    for (const e of c.escolhas) for (const o of e.opcoes) for (const p of o.pericias ?? []) expect(nomes.has(p), `${o.nome}: ${p}`).toBe(true);
    for (const e of c.escolhas) for (const o of e.opcoes) for (const p of o.escolherPericias?.de ?? []) expect(nomes.has(p), `${o.nome}: ${p}`).toBe(true);
  });
  it('aumentos e salvaguardas usam atributos que existem', () => {
    const atributos = new Set(c.atributos.map((a) => a.id));
    for (const e of c.escolhas) for (const o of e.opcoes) for (const a of [...(o.aumentos ?? []), ...(o.salvaguardas ?? [])]) expect(atributos.has(a), `${o.nome}: ${a}`).toBe(true);
  });
  it('ids das opções únicos em cada escolha e chaves de recurso válidas', () => {
    for (const e of c.escolhas) expect(new Set(e.opcoes.map((o) => o.id)).size).toBe(e.opcoes.length);
    for (const r of c.recursos) expect(r.chave).toMatch(/^[a-z]{2,14}$/);
  });
});
