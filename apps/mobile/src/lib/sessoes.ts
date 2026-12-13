import type { Session } from './types';

/** Ordem das sessões de uma campanha, a mesma do servidor no "Sessão N": (scheduledAt, createdAt, id). */
export function ordenarSessoes(lista: Session[]): Session[] {
  const chave = (x: Session) => [x.scheduledAt, x.createdAt ?? '', x.id] as const;
  return [...lista].sort((a, b) => {
    const [ka, kb] = [chave(a), chave(b)];
    for (let i = 0; i < 3; i++) if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
    return 0;
  });
}
