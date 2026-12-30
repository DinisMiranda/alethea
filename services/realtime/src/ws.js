import { WebSocketServer } from 'ws';
import { logger } from './lib/logger.js';
import { vistaPara } from './services/regras.js';

export const CAMINHO = '/api/combates/ws';
/** Códigos de fecho para o cliente saber se vale a pena voltar a ligar. */
export const FECHO = { semSessao: 4401, semAcesso: 4403, indisponivel: 4503, aReiniciar: 1012 };

/**
 * Ligações abertas desta réplica, agrupadas por campanha.
 *
 * O WebSocket só envia: as escritas entram pela API REST. O cliente apresenta-se na primeira
 * mensagem ({ token, campaignId }, ou { tv } numa TV), porque o gateway regista os URLs nos logs. A partir daí recebe
 * { tipo: 'combate', combate } a cada mudança, sempre com o combate inteiro (ou null).
 */
export function createTempoReal({ autenticar, estado, log = logger, pingMs = 25_000, esperaMs = 5_000, repetirMs = 2_000 }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const salas = new Map(); // campaignId → { ligacoes, aEnviar, outraVez }

  function sair(campaignId, ws) {
    const sala = salas.get(campaignId);
    sala?.ligacoes.delete(ws);
    if (sala && !sala.ligacoes.size) salas.delete(campaignId);
  }

  /**
   * Lê o combate uma vez e envia-o a cada ligação da campanha, filtrado pelo papel. Um aviso que
   * chegue a meio de um envio dá origem a outro no fim: ninguém recebe um estado antigo depois do novo.
   */
  async function difundir(campaignId) {
    const sala = salas.get(campaignId);
    if (!sala) return;
    if (sala.aEnviar) { sala.outraVez = true; return; }
    sala.aEnviar = true;
    try {
      do {
        sala.outraVez = false;
        const combate = await estado(campaignId);
        for (const [ws, quem] of sala.ligacoes) {
          if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ tipo: 'combate', combate: combate && vistaPara(combate, quem.papel, quem.userId, quem.opcoes) }));
        }
      } while (sala.outraVez);
    } catch (err) {
      log.warn({ err: err.message, campaignId }, 'não foi possível enviar o combate, nova tentativa');
      setTimeout(() => difundir(campaignId), repetirMs).unref();
    } finally {
      sala.aEnviar = false;
    }
  }

  wss.on('connection', (ws) => {
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });
    ws.on('error', (err) => log.info({ err: err.message }, 'erro numa ligação WebSocket'));
    const prazo = setTimeout(() => ws.close(FECHO.semSessao, 'Sessão em falta.'), esperaMs);
    ws.once('close', () => clearTimeout(prazo));

    ws.once('message', async (dados) => {
      clearTimeout(prazo);
      let quem;
      try {
        quem = await autenticar(JSON.parse(dados.toString()));
      } catch (err) {
        const codigo = err.status === 403 ? FECHO.semAcesso : err.status >= 500 ? FECHO.indisponivel : FECHO.semSessao;
        ws.close(codigo, codigo === FECHO.semAcesso ? 'Sem acesso a esta campanha.' : codigo === FECHO.indisponivel ? 'Tenta daqui a pouco.' : 'Sessão inválida.');
        return;
      }
      if (ws.readyState !== ws.OPEN) return;
      const { campaignId, expiraEm } = quem;
      if (!salas.has(campaignId)) salas.set(campaignId, { ligacoes: new Map(), aEnviar: false, outraVez: false });
      salas.get(campaignId).ligacoes.set(ws, quem);
      // A ligação não dura mais do que o token (setTimeout não aceita mais de 24 dias).
      const fim = expiraEm && setTimeout(() => ws.close(FECHO.semSessao, 'Sessão expirada.'), Math.min(Math.max(expiraEm - Date.now(), 0), 2 ** 31 - 1));
      ws.once('close', () => { clearTimeout(fim); sair(campaignId, ws); });
      difundir(campaignId);
    });
  });

  // Uma ligação que não responda a um ping até ao seguinte está morta (telemóvel sem rede, por exemplo).
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.vivo) { ws.terminate(); continue; }
      ws.vivo = false;
      ws.ping();
    }
  }, pingMs);
  ping.unref();

  return {
    ligar(server) {
      server.on('upgrade', (req, socket, head) => {
        if (new URL(req.url, 'http://x').pathname !== CAMINHO) { socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); return; }
        wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
      });
    },
    difundir,
    /** Um lançamento da mesa aparece nas TVs que os mostram. Quem está na app já o vê no histórico. */
    mostrarDado({ campaignId, username, label, expression, total, grau }) {
      for (const [ws, quem] of salas.get(campaignId)?.ligacoes ?? []) {
        if (quem.papel !== 'tv' || !quem.opcoes?.dados || ws.readyState !== ws.OPEN) continue;
        ws.send(JSON.stringify({ tipo: 'dado', dado: { quem: username, label: label ?? null, expression, total, grau: grau ?? null } }));
      }
    },
    /** O mestre desligou a TV (fim) ou mudou o que ela mostra: neste caso ela volta a ligar-se e lê as opções novas. */
    mudarTv(tvId, { fim }) {
      for (const { ligacoes } of salas.values()) {
        for (const [ws, quem] of ligacoes) {
          if (quem.tvId === tvId) ws.close(fim ? FECHO.semAcesso : FECHO.aReiniciar, fim ? 'A TV foi desligada.' : 'As opções mudaram.');
        }
      }
    },
    /** Fecha as ligações de quem perdeu o acesso: a uma campanha, a uma pessoa nela, ou a uma pessoa em todas. */
    expulsar({ campaignId, userId }) {
      for (const [id, sala] of salas) {
        if (campaignId && id !== campaignId) continue;
        for (const [ws, quem] of sala.ligacoes) if (!userId || quem.userId === userId) ws.close(FECHO.semAcesso, 'Sem acesso a esta campanha.');
      }
    },
    /** A réplica vai parar: os clientes voltam a ligar-se a outra. */
    fechar() {
      clearInterval(ping);
      for (const ws of wss.clients) ws.close(FECHO.aReiniciar, 'O serviço está a reiniciar.');
      setTimeout(() => { for (const ws of wss.clients) ws.terminate(); }, 2000).unref();
    },
  };
}
