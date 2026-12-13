/** Arte que vem com a app (assets/arte), referida nas fichas e campanhas por alethea://tipo/id. */
export type TipoArte = 'retratos' | 'capas' | 'ilustracoes';
const TIPOS: TipoArte[] = ['retratos', 'capas', 'ilustracoes'];

export function lerArte(url: string | null | undefined): { tipo: TipoArte; id: string } | null {
  const m = /^alethea:\/\/([a-z]+)\/([a-z0-9-]+)$/.exec(url ?? '');
  if (!m || !TIPOS.includes(m[1] as TipoArte)) return null;
  return { tipo: m[1] as TipoArte, id: m[2] };
}

export const refArte = (tipo: TipoArte, id: string) => `alethea://${tipo}/${id}`;
