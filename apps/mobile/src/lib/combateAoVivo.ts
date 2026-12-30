import { create } from 'zustand';
import type { Combate, DadoTv } from './types';

/**
 * Ligação WebSocket ao serviço Tempo real. Só recebe: quem muda o combate fala com a API REST.
 * Sem React nem React Native, para os testes.
 */

/** Fechos em que voltar a tentar não adianta: sessão inválida (4401) e sem acesso à campanha (4403). */
const PARAR = [4401, 4403];

/** 1, 2, 4… até 30 segundos entre tentativas, com uma parte ao acaso para a mesa não voltar toda ao mesmo tempo. */
export const esperaReligar = (tentativa: number, acaso = Math.random()) => Math.min(30_000, 1000 * 2 ** tentativa) * (0.75 + acaso / 4);

type Opcoes = {
  apiUrl: string;
  /** Primeira mensagem: quem é a pessoa e a campanha, ou o token da TV. */
  apresentacao: { token: string; campaignId: string } | { tv: string };
  aoReceber: (c: Combate | null) => void;
  /** Lançamentos da mesa (só chegam à TV). */
  aoLancar?: (d: DadoTv) => void;
  aoMudarEstado: (ligado: boolean) => void;
  /** O servidor recusou a ligação de vez. */
  aoParar: (codigo: number) => void;
  criar?: (url: string) => WebSocket;
};

/** Liga e volta a ligar sozinha quando cai. Devolve a função que a termina. */
export function ligarCombate({ apiUrl, apresentacao, aoReceber, aoLancar, aoMudarEstado, aoParar, criar = (u) => new WebSocket(u) }: Opcoes): () => void {
  const url = `${apiUrl.replace(/^http/, 'ws')}/api/combates/ws`;
  let ws: WebSocket | null = null;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let tentativa = 0;
  let terminada = false;

  const abrir = () => {
    const atual = criar(url);
    ws = atual;
    atual.onopen = () => atual.send(JSON.stringify(apresentacao));
    atual.onmessage = (e) => {
      if (terminada) return;
      let m: { tipo?: string; combate?: Combate | null; dado?: DadoTv };
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.tipo === 'dado' && m.dado) aoLancar?.(m.dado);
      if (m.tipo !== 'combate') return;
      tentativa = 0;
      aoMudarEstado(true);
      aoReceber(m.combate ?? null);
    };
    // O onclose vem sempre a seguir a um erro; é nele que se decide o que fazer.
    atual.onerror = () => {};
    atual.onclose = (e) => {
      if (terminada) return;
      aoMudarEstado(false);
      if (PARAR.includes(e.code)) { terminada = true; aoParar(e.code); return; }
      espera = setTimeout(abrir, esperaReligar(tentativa++));
    };
  };
  abrir();

  return () => {
    if (terminada) return;
    terminada = true;
    clearTimeout(espera);
    ws?.close();
    aoMudarEstado(false);
  };
}

/** A campanha cujo combate a app segue ao vivo: a última que se abriu. Uma só ligação para toda a app. */
type Seguir = { campanha: string | null; ligado: boolean; seguir: (campaignId: string | null) => void };
export const useAoVivo = create<Seguir>((set, get) => ({
  campanha: null,
  ligado: false,
  seguir: (campanha) => { if (get().campanha !== campanha) set({ campanha, ligado: false }); },
}));
