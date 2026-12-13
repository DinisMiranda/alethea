/** Percentagem inteira entre 0 e 100; um máximo de 0 ou inválido dá 0. */
export function percentagem(atual: number, maximo: number): number {
  if (!Number.isFinite(atual) || !Number.isFinite(maximo) || maximo <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, (atual / maximo) * 100)));
}
