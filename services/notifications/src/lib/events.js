import crypto from 'node:crypto';
import amqp from 'amqplib';
import { config } from '../config.js';
import { logger } from './logger.js';

const EXCHANGE = 'alethea.events';
const MAX_PENDENTES = 1000;

/**
 * Cliente de eventos com religação automática.
 *
 * No Swarm o RabbitMQ corre em cluster de 3 nós atrás do proxy interno. Se o nó a que o serviço
 * está ligado cair, a ligação fecha: o cliente volta a ligar-se (o proxy encaminha para outro nó),
 * refaz as subscrições e envia os eventos que ficaram pendentes entretanto.
 *
 * - Publicação com confirmação do broker (confirm channel): um evento que o broker não confirme
 *   volta para os pendentes e é reenviado depois de religar.
 * - Consumo: se o handler falhar, a mensagem volta à fila uma vez (falha passageira, como uma base
 *   de dados a mudar de primário); se falhar outra vez, é descartada para não bloquear a fila.
 * - Nenhum erro do broker (canal fechado, permissão recusada) termina o processo.
 */
export function createEvents({ url, connect = (u) => amqp.connect(u, { timeout: 5000 }), log = logger, esperaMs = 3000, limiteMs = 15000 } = {}) {
  let channel = null;
  let aLigar = null;
  let parado = false;
  const subscricoes = [];
  const pendentes = [];

  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  function guardarPendente(routingKey, message) {
    if (pendentes.length >= MAX_PENDENTES) {
      const perdido = pendentes.shift();
      log.error({ event: perdido.routingKey }, 'evento descartado: demasiados eventos pendentes');
    }
    pendentes.push({ routingKey, message });
  }

  /** ack/nack num canal que entretanto fechou lançam; a mensagem volta à fila sozinha. */
  function seguro(fn) {
    try { fn(); } catch { /* canal fechado: o broker volta a entregar a mensagem */ }
  }

  async function prepararSubscricao(ch, { queue: nome, patterns, handler, porReplica }) {
    // Numa fila por réplica o nome muda a cada ligação: a anterior pode ainda não ter desaparecido.
    const queue = porReplica ? `${nome}.${crypto.randomUUID()}` : nome;
    await ch.assertQueue(queue, porReplica ? { exclusive: true, durable: false, autoDelete: true, arguments: { 'x-queue-type': 'classic' } } : { durable: true });
    for (const p of patterns) await ch.bindQueue(queue, EXCHANGE, p);
    await ch.consume(queue, async (msg) => {
      if (!msg) return;
      try {
        await handler(JSON.parse(msg.content.toString()));
        seguro(() => ch.ack(msg));
      } catch (err) {
        const repetir = !msg.fields.redelivered;
        log.error({ err: err.message, repetir }, 'falha a processar evento');
        seguro(() => ch.nack(msg, false, repetir));
      }
    });
  }

  function enviar(ch, routingKey, message) {
    try {
      ch.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(message)), { persistent: true, contentType: 'application/json' }, (err) => {
        if (err) {
          log.warn({ event: routingKey }, 'evento não confirmado pelo broker, fica pendente');
          guardarPendente(routingKey, message);
        }
      });
      return true;
    } catch {
      guardarPendente(routingKey, message);
      return false;
    }
  }

  // Uma tentativa nunca fica pendurada: se o proxy aceitar a ligação mas o nó não responder,
  // desiste ao fim de limiteMs e tenta de novo (fechando a ligação se ela chegar depois).
  async function ligarComLimite() {
    let expirou = false;
    let temporizador;
    const tentativa = connect(url);
    const limite = new Promise((_, rejeitar) => {
      temporizador = setTimeout(() => { expirou = true; rejeitar(new Error('tempo de ligação esgotado')); }, limiteMs);
    });
    tentativa.then((c) => { if (expirou) c.close().catch(() => {}); }, () => {});
    try {
      return await Promise.race([tentativa, limite]);
    } finally {
      clearTimeout(temporizador);
    }
  }

  async function ligarUmaVez() {
    const conn = await ligarComLimite();
    conn.on('error', (err) => log.warn({ err: err.message }, 'erro na ligação ao RabbitMQ'));
    let ch;
    try {
      ch = await conn.createConfirmChannel();
      ch.on('error', (err) => log.warn({ err: err.message }, 'erro no canal do RabbitMQ'));
      await ch.assertExchange(EXCHANGE, 'topic', { durable: true });
      for (const s of subscricoes) await prepararSubscricao(ch, s);
    } catch (err) {
      conn.close().catch(() => {});
      throw err;
    }
    const perdida = (motivo) => {
      if (channel !== ch) return;
      channel = null;
      conn.close().catch(() => {}); // se só o canal fechou, não deixa a ligação antiga aberta
      if (parado) return;
      log.warn({ motivo }, 'ligação ao RabbitMQ perdida, a religar');
      ligar();
    };
    conn.on('close', () => perdida('close'));
    ch.on('close', () => perdida('canal fechado'));
    channel = ch;
    const aEnviar = pendentes.splice(0);
    for (const { routingKey, message } of aEnviar) enviar(ch, routingKey, message);
    log.info({ reenviados: aEnviar.length }, 'ligado ao RabbitMQ');
  }

  /** Tenta ligar até conseguir (ou até `tentativas` falhar, no arranque). */
  function ligar(tentativas = Infinity) {
    if (aLigar) return aLigar;
    aLigar = (async () => {
      for (let tentativa = 1; tentativa <= tentativas && !parado; tentativa++) {
        try {
          await ligarUmaVez();
          return true;
        } catch (err) {
          log.warn({ tentativa, err: err.message }, 'RabbitMQ indisponível, nova tentativa');
          await esperar(esperaMs);
        }
      }
      return false;
    })().finally(() => { aLigar = null; });
    return aLigar;
  }

  return {
    /** Liga no arranque. Se não estiver configurado, os eventos ficam só no log (útil em testes). */
    async connect() {
      if (!url) return;
      const ok = await ligar(10);
      if (!ok) ligar(); // continua a tentar em segundo plano; o serviço arranca na mesma
    },

    publish(routingKey, payload) {
      const message = { type: routingKey, at: new Date().toISOString(), payload };
      if (!url) {
        log.info({ event: message }, 'evento (sem broker)');
        return;
      }
      if (!channel) {
        guardarPendente(routingKey, message);
        log.warn({ event: routingKey, pendentes: pendentes.length }, 'evento pendente até o RabbitMQ voltar');
        return;
      }
      if (enviar(channel, routingKey, message)) log.info({ event: routingKey }, 'evento publicado');
    },

    /**
     * Subscreve eventos numa fila durável própria do serviço (refeita a cada religação): cada evento
     * chega a uma só réplica. Com porReplica, cada réplica tem uma fila temporária e recebe-os todos.
     */
    async subscribe(queue, patterns, handler, { porReplica = false } = {}) {
      if (!url) return;
      const s = { queue, patterns, handler, porReplica };
      subscricoes.push(s);
      const ch = channel;
      if (ch) {
        try { await prepararSubscricao(ch, s); } catch (err) {
          // O canal caiu a meio: a subscrição fica registada e é refeita quando religar.
          log.warn({ err: err.message, queue }, 'subscrição adiada até religar');
        }
      }
    },

    parar() { parado = true; },
  };
}

const eventos = createEvents({ url: config.rabbitUrl });

export const connectEvents = () => eventos.connect();
export const publish = (routingKey, payload) => eventos.publish(routingKey, payload);
export const subscribe = (queue, patterns, handler, opcoes) => eventos.subscribe(queue, patterns, handler, opcoes);
