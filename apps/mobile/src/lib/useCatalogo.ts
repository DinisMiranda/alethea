import { useCampaign, usePersonalizacao } from './queries';
import { catalogoDaCampanha } from './sistemas/personalizacao';
import { catalogoDe, sistemaDe, type Sistema } from './sistemas';

/**
 * O catálogo do sistema tal como a campanha o usa: o base, com a personalização do mestre por cima quando a campanha
 * a tem e é do mesmo sistema. Sem campanha, sem rede ou sem permissão, fica o base (nada parte).
 * `carregando` serve para não criar uma personagem com o catálogo base enquanto a personalização chega; `erro`, para avisar.
 */
export function useCatalogoDaCampanha(campanhaId: string | null | undefined, sistema: string | null | undefined): { sistema: Sistema; carregando: boolean; erro: boolean; tentarOutraVez: () => void } {
  const id = sistemaDe(sistema);
  const base = catalogoDe(id);
  const campanha = useCampaign(campanhaId ?? '');
  const usa = !!campanhaId && !!campanha.data?.personalizada && sistemaDe(campanha.data.system) === id;
  const p = usePersonalizacao(campanhaId ?? '', usa);
  const carregando = (!!campanhaId && campanha.isLoading) || (usa && p.isLoading);
  // Sem a personalização (erro de rede), quem cria personagens deve saber: o catálogo do livro pode não ser o da mesa.
  const erro = usa && p.isError;
  return { sistema: usa && p.data ? catalogoDaCampanha(base, p.data.personalizacao) : base, carregando, erro, tentarOutraVez: () => { p.refetch(); } };
}
