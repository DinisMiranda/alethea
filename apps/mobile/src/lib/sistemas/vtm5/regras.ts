/** Regras de criação de Vampiro: A Máscara 5e que o assistente precisa. Atributos e perícias em pontos (0 a 5). */

export type Pontos = Record<string, number>;
export type Modelo = 'pau' | 'equilibrado' | 'especialista';

const ATRIBUTOS = ['FOR', 'DES', 'VIG', 'CAR', 'MAN', 'AUT', 'INT', 'RAC', 'DET'];
/** Quantos atributos ficam com cada valor. */
const DISTRIBUICAO: Record<number, number> = { 4: 1, 3: 3, 2: 4, 1: 1 };

/** Modelos de perícias: quantas perícias com cada número de pontos. */
export const MODELOS: Record<Modelo, { nome: string; pontos: Record<number, number> }> = {
  pau: { nome: 'Pau para toda a obra', pontos: { 3: 1, 2: 8, 1: 10 } },
  equilibrado: { nome: 'Equilibrado', pontos: { 3: 3, 2: 5, 1: 7 } },
  especialista: { nome: 'Especialista', pontos: { 4: 1, 3: 3, 2: 3, 1: 3 } },
};

const contar = (valores: number[]) => valores.reduce<Record<number, number>>((c, v) => ({ ...c, [v]: (c[v] ?? 0) + 1 }), {});
const iguais = (a: Record<number, number>, b: Record<number, number>) => {
  const chaves = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...chaves].every((k) => (a[+k] ?? 0) === (b[+k] ?? 0));
};

export function problemasAtributos(p: Pontos): string[] {
  const valores = ATRIBUTOS.map((a) => p[a] ?? 0);
  return iguais(contar(valores), DISTRIBUICAO) ? [] : ['Distribui um atributo a 4, três a 3, quatro a 2 e um a 1.'];
}

export function problemasPericias(modelo: Modelo, p: Pontos): string[] {
  const valores = Object.values(p).filter((v) => v > 0);
  const { nome, pontos } = MODELOS[modelo];
  if (iguais(contar(valores), pontos)) return [];
  const resumo = Object.entries(pontos).sort((a, b) => +b[0] - +a[0]).map(([v, n]) => `${n} com ${v}`).join(', ');
  return [`No modelo ${nome}: ${resumo}.`];
}

const POTENCIA: Record<string, number> = { cria: 0, neonato: 1, ancilla: 2 };

export function recursosIniciais(p: Pontos, geracao: string) {
  const vitalidade = (p.VIG ?? 1) + 3;
  const vontade = (p.AUT ?? 1) + (p.DET ?? 1);
  return {
    vitalidade: { atual: vitalidade, maximo: vitalidade },
    vontade: { atual: vontade, maximo: vontade },
    fome: { atual: 1, maximo: 5 },
    // Ancilla começa com menos 1 de Humanidade.
    humanidade: { atual: geracao === 'ancilla' ? 6 : 7, maximo: 10 },
    potencia: { atual: POTENCIA[geracao] ?? 1, maximo: 10 },
  };
}
