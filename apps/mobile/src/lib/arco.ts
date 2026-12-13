/**
 * Posições (relativas ao centro, y para baixo) de n elementos num arco por cima do centro,
 * como os dados do Menu dos Dados à volta do botão Início. A abertura é o ângulo total em graus.
 */
export function posicoesArco(n: number, raio: number, abertura = 150): { x: number; y: number }[] {
  if (n <= 1) return [{ x: 0, y: -raio }];
  const passo = abertura / (n - 1);
  return Array.from({ length: n }, (_, i) => {
    const graus = -90 - abertura / 2 + passo * i; // -90 = a direito para cima
    const rad = (graus * Math.PI) / 180;
    const arredonda = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
    return { x: arredonda(raio * Math.cos(rad)), y: arredonda(raio * Math.sin(rad)) };
  });
}
