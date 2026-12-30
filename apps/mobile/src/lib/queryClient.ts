import { QueryClient } from '@tanstack/react-query';

const SEMANA = 7 * 24 * 60 * 60 * 1000;

/**
 * Cache única dos pedidos à API. Limpa-se ao terminar sessão para não mostrar dados de outra conta.
 * networkMode 'always': quem decide se há ligação é o resultado do pedido (api.ts); com o valor por omissão,
 * no browser sem rede os pedidos ficavam em pausa em vez de falhar. gcTime longo: a cache fica guardada no aparelho.
 */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, gcTime: SEMANA, networkMode: 'always' }, mutations: { networkMode: 'always' } },
});
