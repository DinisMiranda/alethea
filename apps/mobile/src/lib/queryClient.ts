import { QueryClient } from '@tanstack/react-query';

/** Cache única dos pedidos à API. Limpa-se ao terminar sessão para não mostrar dados de outra conta. */
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });
