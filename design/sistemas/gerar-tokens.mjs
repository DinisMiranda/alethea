// Gera design/sistemas/tokens.css a partir de @alethea/tokens (sem hex escritos à mão nos protótipos).
// Uso (na raiz do repositório): node design/sistemas/gerar-tokens.mjs > design/sistemas/tokens.css
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
for (const f of ['primitives', 'colors', 'typography', 'layout', 'index']) {
  const codigo = readFileSync(new URL(`../../packages/tokens/src/${f}.ts`, import.meta.url), 'utf8');
  writeFileSync(join(dir, `${f}.ts`), codigo.replace(/from '\.\/([a-z]+)'/g, "from './$1.ts'"));
}
const t = await import(join(dir, 'index.ts'));
const linhas = [];
const flat = (obj, pre, out) => { for (const [k, v] of Object.entries(obj)) { const n = `${pre}-${k}`; if (v && typeof v === 'object') flat(v, n, out); else out.push([n, v]); } return out; };
const bloco = (sel, tema) => `${sel} {\n${flat(tema, '-', []).map(([n, v]) => `  ${n}: ${v};`).join('\n')}\n}`;
linhas.push('/* GERADO a partir de packages/tokens (design/sistemas/gerar-tokens.mjs). Não editar à mão. */');
linhas.push(bloco(':root, [data-tema="escuro"]', t.escuro));
linhas.push(bloco('[data-tema="claro"]', t.claro));
const sp = Object.entries(t.spacing).map(([k, v]) => `  --espaco-${k}: ${v}px;`).join('\n');
const ra = Object.entries(t.radius).map(([k, v]) => `  --raio-${k}: ${v}px;`).join('\n');
const du = Object.entries(t.duration).map(([k, v]) => `  --duracao-${k}: ${v}ms;`).join('\n');
const ty = [];
for (const [g, v] of Object.entries(t.typography)) {
  const add = (nome, s) => ty.push(`.t-${nome} { font-family: '${s.fontFamily}'; font-size: ${s.fontSize}px;${s.lineHeight ? ` line-height: ${s.lineHeight}px;` : ''}${s.fontStyle ? ` font-style: ${s.fontStyle};` : ''}${s.letterSpacing ? ` letter-spacing: ${s.letterSpacing}px;` : ''}${s.textTransform ? ` text-transform: ${s.textTransform};` : ''} }`);
  if ('fontFamily' in v) add(g, v); else for (const [k, s] of Object.entries(v)) add(`${g}-${k}`, s);
}
linhas.push(`:root {\n${sp}\n${ra}\n${du}\n  --alvo-toque: ${t.touchTarget}px;\n}`);
linhas.push(ty.join('\n'));
const F = '../../node_modules/@expo-google-fonts';
const fontes = Object.values(t.fonts).map((nome) => {
  const pasta = nome.startsWith('Grenze') ? 'grenze-gotisch' : nome.startsWith('Afacad') ? 'afacad-flux' : 'cinzel-decorative';
  const peso = nome.split('_')[1];
  return `@font-face { font-family: '${nome}'; src: url('${F}/${pasta}/${peso}/${nome}.ttf'); font-display: block; }`;
});
linhas.unshift(fontes.join('\n'));
process.stdout.write(linhas.join('\n\n') + '\n');
