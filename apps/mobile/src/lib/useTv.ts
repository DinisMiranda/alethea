import { useEffect, useState } from 'react';
import { API_URL } from './api';
import { maisRecente } from './combate';
import { ligarCombate } from './combateAoVivo';
import { storage } from './storage';
import { TEMPO_DADO } from './tv';
import type { Combate, DadoTv, MesaTv, OpcoesTv } from './types';

/** O token da TV só lê uma mesa e dura uma sessão. Desaparece ao fechar o separador, como a sessão da app. */
const CHAVE = 'alethea.tv';
const ESPERA = 2000;
type Guardado = { token: string; codigo: string };
type Estado = { ligada: boolean; mesa: MesaTv | null; opcoes: OpcoesTv | null };

/** Sem passar pelo cliente da app: uma TV que perde o acesso não pode terminar a sessão de quem usa o mesmo browser. */
async function pedir<T>(caminho: string, init: RequestInit = {}): Promise<{ status: number; corpo: T | null }> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch(`${API_URL}/api/combates/tvs${caminho}`, { ...init, signal: c.signal });
    return { status: r.status, corpo: r.ok ? ((await r.json()) as T) : null };
  } catch {
    return { status: 0, corpo: null };
  } finally {
    clearTimeout(t);
  }
}
const lerEstado = (token: string) => pedir<Estado>('/estado', { headers: { Authorization: `Bearer ${token}` } });

export type VistaTv = {
  /** O código a mostrar; null enquanto se pede. */
  codigo: string | null;
  mesa: MesaTv | null;
  opcoes: OpcoesTv;
  combate: Combate | null;
  dado: DadoTv | null;
  semLigacao: boolean;
};
const INICIO: VistaTv = { codigo: null, mesa: null, opcoes: { iniciativa: true, dados: true, vidaInimigos: false }, combate: null, dado: null, semLigacao: false };

/** Pede um código, espera que o mestre o aprove e segue a mesa. Desligada ou expirada, volta ao princípio com outro código. */
export function useTv(): VistaTv {
  const [v, setV] = useState<VistaTv>(INICIO);

  useEffect(() => {
    let parado = false;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let apagarDado: ReturnType<typeof setTimeout> | undefined;
    let desligar: (() => void) | undefined;
    const mudar = (x: Partial<VistaTv>) => { if (!parado) setV((a) => ({ ...a, ...x })); };
    const depois = (f: () => void) => { if (!parado) espera = setTimeout(f, ESPERA); };

    async function recomecar() {
      await storage.remove(CHAVE, { sessao: true });
      if (parado) return;
      setV(INICIO);
      void pedirCodigo();
    }

    async function pedirCodigo() {
      const { corpo } = await pedir<Guardado>('', { method: 'POST' });
      if (parado) return;
      if (!corpo) { mudar({ semLigacao: true }); depois(pedirCodigo); return; }
      const g = { token: corpo.token, codigo: corpo.codigo };
      await storage.set(CHAVE, JSON.stringify(g), { sessao: true });
      mudar({ codigo: g.codigo, semLigacao: false });
      depois(() => esperar(g));
    }

    async function esperar(g: Guardado) {
      const { status, corpo } = await lerEstado(g.token);
      if (parado) return;
      if (status === 401) { void recomecar(); return; }
      if (!corpo?.ligada) { mudar({ codigo: g.codigo, semLigacao: !corpo }); depois(() => esperar(g)); return; }
      mostrar(corpo);
      seguir(g.token);
    }
    const mostrar = (e: Estado) => mudar({ codigo: null, mesa: e.mesa, semLigacao: false, ...(e.opcoes ? { opcoes: e.opcoes } : {}) });

    function seguir(token: string) {
      let ligado = false;
      desligar = ligarCombate({
        apiUrl: API_URL, apresentacao: { tv: token },
        aoReceber: (c) => { if (!parado) setV((a) => ({ ...a, combate: maisRecente(a.combate, c) })); },
        aoLancar: (dado) => {
          mudar({ dado });
          clearTimeout(apagarDado);
          apagarDado = setTimeout(() => mudar({ dado: null }), TEMPO_DADO);
        },
        aoMudarEstado: (agora) => {
          if (agora === ligado) return;
          ligado = agora;
          mudar({ semLigacao: !agora });
          // O serviço fecha a ligação quando o mestre muda as opções: ao voltar, lê-as.
          if (agora) void lerEstado(token).then(({ corpo }) => { if (corpo) mostrar(corpo); });
        },
        aoParar: () => { void recomecar(); },
      });
    }

    void storage.get(CHAVE, { sessao: true }).then((raw) => {
      if (parado) return;
      try {
        const g = JSON.parse(raw ?? '') as Guardado;
        if (g.token && g.codigo) { void esperar(g); return; }
      } catch { /* nada guardado: começa de novo */ }
      void pedirCodigo();
    });
    return () => { parado = true; clearTimeout(espera); clearTimeout(apagarDado); desligar?.(); };
  }, []);

  return v;
}
