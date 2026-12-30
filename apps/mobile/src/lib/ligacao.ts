import { create } from 'zustand';

/** Se a app consegue falar com o servidor. Muda com o resultado de cada pedido (ver api.ts), não com o estado do Wi-Fi. */
export const useLigacao = create<{ emLinha: boolean }>(() => ({ emLinha: true }));

export const emLinha = () => useLigacao.getState().emLinha;

export function marcarLigacao(valor: boolean) {
  if (emLinha() !== valor) useLigacao.setState({ emLinha: valor });
}
