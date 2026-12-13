/** Regras de criação de Ordem Paranormal (NEX 5 %). Funções puras, testadas em regras.test.ts. */
export type AtributosOrdem = Record<'AGI' | 'FOR' | 'INT' | 'PRE' | 'VIG', number>;
export type ClasseOrdem = 'combatente' | 'especialista' | 'ocultista';

/** Começam todos em 1 (soma 5) com 4 pontos; baixar um para 0 dá 1 ponto. A soma final é sempre 9. */
const SOMA_FINAL = 9;

export const pontosRestantes = (a: AtributosOrdem) => SOMA_FINAL - Object.values(a).reduce((t, v) => t + v, 0);

export function problemasAtributos(a: AtributosOrdem): string[] {
  const v = Object.values(a);
  const erros: string[] = [];
  if (v.some((x) => x > 3)) erros.push('Nenhum atributo pode passar de 3 na criação.');
  if (v.some((x) => x < 0)) erros.push('Nenhum atributo pode ficar abaixo de 0.');
  if (v.filter((x) => x === 0).length > 1) erros.push('Só um atributo pode ficar a 0.');
  const resto = pontosRestantes(a);
  if (resto < 0) erros.push('Gastaste pontos a mais.');
  if (resto > 0) erros.push(`Ainda tens ${resto} ${resto === 1 ? 'ponto' : 'pontos'} para gastar.`);
  return erros;
}

const CLASSES: Record<ClasseOrdem, { pv: number; pe: number; san: number; livres: number; fixas: string[] }> = {
  combatente: { pv: 20, pe: 2, san: 12, livres: 1, fixas: [] },
  especialista: { pv: 16, pe: 3, san: 16, livres: 7, fixas: [] },
  ocultista: { pv: 12, pe: 4, san: 20, livres: 3, fixas: ['Ocultismo', 'Vontade'] },
};

export function recursosIniciais(classe: ClasseOrdem, a: AtributosOrdem) {
  const c = CLASSES[classe];
  return { pv: c.pv + a.VIG, pe: c.pe + a.PRE, san: c.san };
}

/** Perícias à escolha dadas pela classe (além das da origem e das fixas). O combatente escolhe ainda Luta/Pontaria e Fortitude/Reflexos. */
export const escolhasLivresDaClasse = (classe: ClasseOrdem, intelecto: number) => Math.max(0, CLASSES[classe].livres + intelecto);

export const periciasFixas = (classe: ClasseOrdem) => CLASSES[classe].fixas;

/** Bónus de treino: treinado +5, veterano +10, expert +15. */
export const BONUS_TREINO = { treinado: 5, veterano: 10, expert: 15 } as const;
