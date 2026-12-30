import { create } from 'zustand';
import type { DadoDef } from './dados/mao';
import type { RollBody } from './types';

export type ContextoTeste = {
  characterId: string;
  nome: string;
  campaignId?: string;
  /** resumo e plano: a mão certa para o sistema da ficha, mostrada antes do resultado. */
  pericias: { nome: string; atributo?: string; resumo?: string; plano?: DadoDef[] }[];
};

/** Um teste da ficha (ou um ritual, uma arma) que cai na mesa dos Dados com uma faixa de contexto. */
export type TesteMesa = { titulo: string; resumo: string; body: RollBody; plano: DadoDef[]; /** De onde veio, para voltar lá com um toque. */ fichaId?: string };
/** Pedido para a mesa lançar logo ao abrir (menu rápido, ficha). `id` distingue pedidos iguais seguidos. */
export type LancarAoAbrir = { id: number; expressao?: string };

type Mesa = {
  menuDadosAberto: boolean;
  /** Com uma ficha aberta, o menu dos dados oferece "Testar perícia…" desta personagem. */
  contextoTeste: ContextoTeste | null;
  abrirDados: () => void;
  fecharDados: () => void;
  definirContexto: (c: ContextoTeste) => void;
  /** A ficha limpa ao sair; só apaga se o contexto ainda for o dela. */
  limparContexto: (characterId: string) => void;
  testeMesa: TesteMesa | null;
  lancarAoAbrir: LancarAoAbrir | null;
  /** Leva um teste para a mesa e lança-o. */
  testarNaMesa: (t: TesteMesa) => void;
  /** Põe uma expressão na mão (sem contexto) e lança-a. */
  lancarExpressao: (expressao: string) => void;
  sairDoTeste: () => void;
  consumirLancamento: (id: number) => void;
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
  testeMesa: null,
  lancarAoAbrir: null,
  testarNaMesa: (t) => set({ testeMesa: t, lancarAoAbrir: { id: Date.now() } }),
  lancarExpressao: (expressao) => set({ testeMesa: null, lancarAoAbrir: { id: Date.now(), expressao } }),
  sairDoTeste: () => set({ testeMesa: null }),
  consumirLancamento: (id) => { if (get().lancarAoAbrir?.id === id) set({ lancarAoAbrir: null }); },
}));
