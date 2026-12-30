import crypto from 'node:crypto';
import { conflict, forbidden, HttpError, notFound } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { escreverIniciativa, juntar, lancarIniciativa, passarTurno, tirar, vistaPara } from './regras.js';

/** Recurso da ficha que conta como vida: PV na maioria dos sistemas, Vitalidade no Vampiro. */
const VIDA = ['pv', 'vitalidade'];
const limitar = (n, maximo) => Math.max(0, Math.min(n, maximo));

export function createCombateService({ combates, campanhas, fichas, aleatorio = (n) => crypto.randomInt(1, n + 1), avisar = () => {}, log = logger }) {
  /** Combate e papel de quem pede. Quem não é da campanha recebe 403. */
  async function abrir(id, { userId, token }) {
    const combate = await combates.porId(id);
    if (!combate) throw notFound('Combate');
    return { combate, papel: await campanhas.papel(combate.campaignId, userId, token) };
  }
  async function abrirComoMestre(id, quem) {
    const { combate, papel } = await abrir(id, quem);
    if (papel !== 'mestre') throw forbidden('Só o mestre pode fazer isto.');
    return combate;
  }

  /** Atualiza a cópia dos PV com o que está nas fichas, que podem ter mudado fora do combate. */
  async function comPvDasFichas(combate) {
    const ids = combate.combatentes.filter((p) => p.recurso).map((p) => p.characterId);
    if (combate.estado === 'terminado' || !ids.length) return combate;
    try {
      const lidas = new Map((await fichas.ler(ids, { timeoutMs: 1500, retries: 0 })).map((f) => [f.id, f]));
      for (const p of combate.combatentes) {
        const f = lidas.get(p.characterId);
        const r = f?.campaignId === combate.campaignId ? f.resources?.[p.recurso] : undefined;
        if (r) { p.pvAtual = r.atual; p.pvMaximo = r.maximo; }
      }
    } catch (err) {
      // Com o Personagens em baixo, o combate continua com os últimos PV conhecidos.
      log.warn({ err: err.message, combateId: combate.id }, 'PV das fichas indisponíveis, uso a última cópia');
    }
    return combate;
  }
  const vista = async (combate, papel, userId) => vistaPara(await comPvDasFichas(combate), papel, userId);

  /** Escreve só se ninguém mudou o combate desde a versão que o cliente leu. */
  async function escrever(id, versao, mudar) {
    const combate = await combates.alterar(id, async (c) => {
      if (c.estado === 'terminado') throw conflict('Este combate já terminou.');
      if (c.versao !== versao) throw new HttpError(409, 'O combate mudou entretanto. Atualiza e tenta outra vez.', { versao: c.versao });
      await mudar(c);
    });
    if (!combate) throw notFound('Combate');
    avisar(combate.campaignId);
    return combate;
  }
  async function escreverComoMestre(id, quem, versao, mudar) {
    await abrirComoMestre(id, quem);
    return vista(await escrever(id, versao, mudar), 'mestre', quem.userId);
  }

  /** Fichas e inimigos do pedido, prontos a entrar no combate. */
  async function prepararCombatentes(pedidos, campaignId) {
    const ids = [...new Set(pedidos.map((p) => p.characterId).filter(Boolean))];
    const lidas = new Map((await fichas.ler(ids)).map((f) => [f.id, f]));
    return pedidos.map((p) => {
      const comum = { id: crypto.randomUUID(), iniciativa: p.iniciativa ?? null, visivel: p.visivel ?? true, condicoes: p.condicoes ?? [] };
      if (!p.characterId) {
        const pvMaximo = p.pvMaximo ?? null;
        return { ...comum, characterId: null, ownerId: null, recurso: null, nome: p.nome, pvMaximo, pvAtual: pvMaximo };
      }
      const f = lidas.get(p.characterId);
      if (f?.campaignId !== campaignId) throw new HttpError(400, 'Essa ficha não está nesta campanha.');
      const recurso = VIDA.find((k) => f.resources?.[k]) ?? null;
      const r = f.resources?.[recurso];
      return { ...comum, characterId: f.id, ownerId: f.ownerId, recurso, nome: f.name, pvAtual: r?.atual ?? null, pvMaximo: r?.maximo ?? null };
    });
  }

  async function tirarFichasDe(userId, campaignId) {
    for (const id of await combates.comFichasDe(userId, campaignId)) {
      const combate = await combates.alterar(id, (c) => {
        for (const p of c.combatentes.filter((x) => x.ownerId === userId)) tirar(c, p.id);
      });
      if (combate) avisar(combate.campaignId);
    }
  }

  return {
    async criar(campaignId, quem) {
      if (await campanhas.papel(campaignId, quem.userId, quem.token) !== 'mestre') throw forbidden('Só o mestre pode abrir um combate.');
      const combate = await combates.criar(campaignId, quem.userId);
      if (!combate) throw conflict('Esta campanha já tem um combate aberto.');
      avisar(campaignId);
      return vistaPara(combate, 'mestre', quem.userId);
    },
    /** O combate por terminar da campanha, ou null. */
    async aberto(campaignId, quem) {
      const papel = await campanhas.papel(campaignId, quem.userId, quem.token);
      const combate = await combates.abertoDaCampanha(campaignId);
      return { combate: combate && await vista(combate, papel, quem.userId) };
    },
    /** Quem abriu uma ligação em tempo real, se puder ver esta campanha. */
    async entrar(campaignId, quem) {
      return { campaignId, userId: quem.userId, papel: await campanhas.papel(campaignId, quem.userId, quem.token) };
    },
    /** O combate aberto por filtrar: quem o envia tem de passar cada cópia por vistaPara. */
    async estado(campaignId) {
      const combate = await combates.abertoDaCampanha(campaignId);
      return combate && comPvDasFichas(combate);
    },
    async juntar(id, quem, { versao, combatentes }) {
      const { campaignId } = await abrirComoMestre(id, quem);
      const novos = await prepararCombatentes(combatentes, campaignId);
      return vista(await escrever(id, versao, (c) => juntar(c, novos)), 'mestre', quem.userId);
    },
    tirar: (id, combatenteId, quem, versao) => escreverComoMestre(id, quem, versao, (c) => tirar(c, combatenteId)),

    /** O mestre muda tudo; o jogador só os PV da sua ficha. */
    async mudarCombatente(id, combatenteId, quem, { versao, pvAtual, condicoes, visivel }) {
      const { papel } = await abrir(id, quem);
      const combate = await escrever(id, versao, async (c) => {
        const p = c.combatentes.find((x) => x.id === combatenteId);
        if (papel !== 'mestre') {
          if (!p || (!p.visivel && p.ownerId !== quem.userId)) throw notFound('Combatente');
          if (p.ownerId !== quem.userId) throw forbidden('Só podes mudar os PV da tua personagem.');
          if (condicoes !== undefined || visivel !== undefined) throw forbidden('Só o mestre muda as condições e a visibilidade.');
        }
        if (!p) throw notFound('Combatente');
        if (condicoes !== undefined) p.condicoes = condicoes;
        if (visivel !== undefined) p.visivel = visivel;
        if (pvAtual === undefined) return;
        if (p.pvMaximo === null) throw new HttpError(400, 'Este combatente não tem PV.');
        if (!p.characterId) { p.pvAtual = limitar(pvAtual, p.pvMaximo); return; }
        // A ficha é gravada antes de o combate ficar fechado: se falhar, nada muda nos dois lados.
        const r = await fichas.guardarRecurso({ characterId: p.characterId, campaignId: c.campaignId, recurso: p.recurso, atual: pvAtual });
        p.pvAtual = r.atual;
        p.pvMaximo = r.maximo;
      });
      return vista(combate, papel, quem.userId);
    },

    iniciativa: (id, quem, { versao, valores, dado, bonus }) => escreverComoMestre(id, quem, versao, (c) => {
      if (!c.combatentes.length) throw new HttpError(400, 'Junta combatentes antes de lançar a iniciativa.');
      if (valores) escreverIniciativa(c, valores);
      else lancarIniciativa(c, { dado, bonus }, aleatorio);
    }),
    turno: (id, quem, { versao, direcao }) => escreverComoMestre(id, quem, versao, (c) => passarTurno(c, direcao)),
    /** Guarda os PV finais das fichas: depois de terminado, o combate já não muda com elas. */
    terminar: (id, quem, versao) => escreverComoMestre(id, quem, versao, async (c) => {
      await comPvDasFichas(c);
      c.estado = 'terminado';
      c.turno = null;
    }),

    onCampaignDeleted: (campaignId) => combates.removerDaCampanha(campaignId),
    onMemberRemoved: (campaignId, userId) => tirarFichasDe(userId, campaignId),
    /** A conta foi apagada: saem os combates que mestrava e as suas fichas dos outros. */
    async onUserDeleted(userId) {
      for (const campaignId of await combates.removerDoMestre(userId)) avisar(campaignId);
      await tirarFichasDe(userId);
    },
  };
}
