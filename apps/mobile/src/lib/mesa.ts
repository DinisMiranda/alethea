import { create } from 'zustand';

export type ContextoTeste = {
  characterId: string;
  nome: string;
  campaignId?: string;
  pericias: { nome: string; atributo?: string }[];
};

type Mesa = {
  menuDadosAberto: boolean;
  /** Com uma ficha aberta, o menu dos dados oferece "Testar perícia…" desta personagem. */
  contextoTeste: ContextoTeste | null;
  abrirDados: () => void;
  fecharDados: () => void;
  definirContexto: (c: ContextoTeste) => void;
  /** A ficha limpa ao sair; só apaga se o contexto ainda for o dela. */
  limparContexto: (characterId: string) => void;
};

/** Estado partilhado entre a NavBar, o Menu dos Dados e a Ficha. */
export const useMesa = create<Mesa>((set, get) => ({
  menuDadosAberto: false,
  contextoTeste: null,
  abrirDados: () => set({ menuDadosAberto: true }),
  fecharDados: () => set({ menuDadosAberto: false }),
  definirContexto: (c) => set({ contextoTeste: c }),
  limparContexto: (id) => {
    if (get().contextoTeste?.characterId === id) set({ contextoTeste: null });
  },
}));
