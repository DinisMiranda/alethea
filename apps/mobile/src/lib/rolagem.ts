/** Índice da página a partir do deslocamento horizontal, limitado ao intervalo válido. */
export function indiceDe(x: number, passo: number, total: number): number {
  if (!passo || total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, Math.round(x / passo)));
}

/** O cartão ativo de um carrossel, sempre dentro da lista (que pode ter encolhido entretanto). */
export function indiceAtivo(i: number, total: number): number {
  return Math.max(0, Math.min(total - 1, i));
}
