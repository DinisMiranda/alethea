import type { ImageSourcePropType } from 'react-native';
import { lerArte } from './arte';
import { CATALOGO } from './arteCatalogo';

/** Fonte da imagem de um retrato ou capa: arte da app (alethea://…) ou um endereço http(s). */
export function fonteImagem(url: string | null | undefined): ImageSourcePropType | undefined {
  if (!url) return undefined;
  const arte = lerArte(url);
  if (arte) return CATALOGO[arte.tipo].find((i) => i.id === arte.id)?.fonte;
  return /^https?:\/\//i.test(url) ? { uri: url } : undefined;
}
