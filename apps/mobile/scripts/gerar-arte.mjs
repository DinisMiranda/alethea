// Gera src/lib/arteCatalogo.ts a partir de assets/arte/manifesto.json.
// O Metro só empacota imagens com require() de caminho fixo, por isso o catálogo é gerado.
// Correr depois de mudar a arte: npm run arte -w apps/mobile
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifesto = join(raiz, 'assets/arte/manifesto.json');
const saida = join(raiz, 'src/lib/arteCatalogo.ts');
const dados = existsSync(manifesto) ? JSON.parse(readFileSync(manifesto, 'utf8')) : {};

const ID = /^[a-z0-9-]+$/;
const linhas = [];
for (const tipo of ['retratos', 'capas', 'ilustracoes']) {
  const itens = dados[tipo] ?? [];
  linhas.push(`  ${tipo}: [`);
  const vistos = new Set();
  for (const { id, ficheiro, descricao } of itens) {
    if (!ID.test(id ?? '')) throw new Error(`id inválido: ${id}`);
    if (vistos.has(id)) throw new Error(`id repetido em ${tipo}: ${id}`);
    vistos.add(id);
    if (typeof ficheiro !== 'string' || !/^[a-z]+\/[a-z0-9-]+\.(webp|png|jpe?g)$/.test(ficheiro)) throw new Error(`ficheiro inválido: ${ficheiro}`);
    if (!existsSync(join(raiz, 'assets/arte', ficheiro))) throw new Error(`falta o ficheiro: ${ficheiro}`);
    linhas.push(`    { id: ${JSON.stringify(id)}, descricao: ${JSON.stringify(descricao ?? '')}, fonte: require(${JSON.stringify(`../../assets/arte/${ficheiro}`)}) },`);
  }
  linhas.push('  ],');
}

writeFileSync(saida, `// Gerado por scripts/gerar-arte.mjs a partir de assets/arte/manifesto.json. Não editar à mão.
import type { ImageSourcePropType } from 'react-native';
import type { TipoArte } from './arte';

export type ItemArte = { id: string; descricao: string; fonte: ImageSourcePropType };

export const CATALOGO: Record<TipoArte, ItemArte[]> = {
${linhas.join('\n')}
};
`);
console.log(`arteCatalogo.ts: ${['retratos', 'capas', 'ilustracoes'].map((t) => `${(dados[t] ?? []).length} ${t}`).join(', ')}`);
