import { COC7 } from './coc7/catalogo';
import { DND5E } from './dnd5e/catalogo';
import { ORDEM } from './ordem/catalogo';
import { PF2E } from './pf2e/catalogo';
import { PROPRIO } from './proprio/catalogo';
import { T20 } from './t20/catalogo';
import { VTM5 } from './vtm5/catalogo';
import type { ResumoSistema, Sistema, SistemaId } from './tipos';

export type * from './tipos';

/** Sistemas sugeridos na criação de campanhas e personagens (relatório de CMU, secção 1.2). */
export const SISTEMAS: ResumoSistema[] = [
  { id: 'dnd5e', nome: 'D&D 5e', descricao: 'Fantasia · sistema popular' },
  { id: 'ordem', nome: 'Ordem Paranormal', descricao: 'Investigação · paranormal' },
  { id: 'pf2e', nome: 'Pathfinder 2e', descricao: 'Fantasia · regras avançadas' },
  { id: 'coc7', nome: 'Call of Cthulhu 7e', descricao: 'Investigação · horror' },
  { id: 'vtm5', nome: 'Vampiro: A Máscara 5e', descricao: 'Horror pessoal · intriga' },
  { id: 't20', nome: 'Tormenta20', descricao: 'Fantasia · aventura' },
  { id: 'proprio', nome: 'Sistema próprio', descricao: 'Personaliza as regras da tua mesa' },
];

/** Um catálogo por sistema. Os que têm assistente: Ordem, D&D e Vampiro; os outros criam-se à mão. */
const CATALOGOS: Record<SistemaId, Sistema> = { ordem: ORDEM, dnd5e: DND5E, vtm5: VTM5, pf2e: PF2E, coc7: COC7, t20: T20, proprio: PROPRIO };

export const catalogoDe = (id: SistemaId): Sistema => CATALOGOS[id];

/** Nomes alternativos que já existem em fichas e campanhas guardadas. */
const ALIASES: Record<string, SistemaId> = {
  'ordem-paranormal': 'ordem',
  'dnd': 'dnd5e',
  'd&d': 'dnd5e',
  'dungeons & dragons 5e': 'dnd5e',
  'pathfinder': 'pf2e',
  'call of cthulhu': 'coc7',
  'vampiro': 'vtm5',
  'vampire: the masquerade 5e': 'vtm5',
};

const normalizar = (s: string) => s.trim().toLowerCase();

/** Id do sistema a partir do nome guardado na ficha ou na campanha; o que não se conhece é um sistema próprio. */
export function sistemaDe(nome: string | null | undefined): SistemaId {
  const n = normalizar(nome ?? '');
  if (!n) return 'proprio';
  return SISTEMAS.find((s) => normalizar(s.nome) === n || s.id === n)?.id ?? ALIASES[n] ?? 'proprio';
}

/** Os sistemas que a pessoa joga primeiro, pela ordem do catálogo; os que ela acrescentou à mão entram também. */
export function ordenarSistemas(preferidos: string[] | undefined): { nome: string; descricao: string }[] {
  const meus = new Set(preferidos ?? []);
  const proprios = [...meus].filter((n) => !SISTEMAS.some((s) => s.nome === n)).map((nome) => ({ nome, descricao: 'Adicionado por ti' }));
  return [...SISTEMAS.filter((s) => meus.has(s.nome)), ...proprios, ...SISTEMAS.filter((s) => !meus.has(s.nome))];
}

export const ESTADO_CAMPANHA = { ativa: 'Ativa', pausada: 'Pausa', terminada: 'Terminada' } as const;
export const PAPEL = { mestre: 'Mestre', jogador: 'Jogador' } as const;
