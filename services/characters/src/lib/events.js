import amqp from 'amqplib';
import { config } from '../config.js';
import { logger } from './logger.js';

const EXCHANGE = 'alethea.events';
let channel;

/** Liga ao RabbitMQ. Se não estiver configurado, os eventos ficam só no log (útil em testes). */
export async function connectEvents() {
  if (!config.rabbitUrl) return;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      const conn = await amqp.connect(config.rabbitUrl);
      channel = await conn.createChannel();
      await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
      logger.info('ligado ao RabbitMQ');
      return;
    } catch (err) {
      logger.warn({ attempt, err: err.message }, 'RabbitMQ indisponível, nova tentativa');
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

export function publish(routingKey, payload) {
  const message = { type: routingKey, at: new Date().toISOString(), payload };
  if (!channel) {
    logger.info({ event: message }, 'evento (sem broker)');
    return;
  }
  channel.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(message)), { persistent: true, contentType: 'application/json' });
  logger.info({ event: routingKey }, 'evento publicado');
}

/** Subscreve eventos numa fila durável própria do serviço. */
export async function subscribe(queue, patterns, handler) {
  if (!channel) return;
  await channel.assertQueue(queue, { durable: true });
  for (const p of patterns) await channel.bindQueue(queue, EXCHANGE, p);
  await channel.consume(queue, async (msg) => {
    if (!msg) return;
    try {
      await handler(JSON.parse(msg.content.toString()));
      channel.ack(msg);
    } catch (err) {
      logger.error({ err: err.message }, 'falha a processar evento');
      channel.nack(msg, false, false);
    }
  });
}
