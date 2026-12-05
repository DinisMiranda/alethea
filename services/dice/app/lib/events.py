"""Publicação de eventos no RabbitMQ (exchange topic alethea.events)."""
import json
import logging
from datetime import datetime, timezone

import aio_pika

from app.config import config
from app.lib.logging import log

EXCHANGE = "alethea.events"
_exchange: aio_pika.abc.AbstractExchange | None = None
_connection = None


async def connect_events() -> None:
    global _exchange, _connection
    if not config.rabbit_url:
        return
    try:
        _connection = await aio_pika.connect_robust(config.rabbit_url)
        channel = await _connection.channel()
        _exchange = await channel.declare_exchange(EXCHANGE, aio_pika.ExchangeType.TOPIC, durable=True)
        log(logging.INFO, "ligado ao RabbitMQ")
    except Exception as exc:  # o serviço continua a funcionar sem eventos
        log(logging.WARNING, "RabbitMQ indisponível", err=str(exc))


async def publish(routing_key: str, payload: dict) -> None:
    message = {"type": routing_key, "at": datetime.now(timezone.utc).isoformat(), "payload": payload}
    if _exchange is None:
        log(logging.INFO, "evento (sem broker)", event=routing_key)
        return
    await _exchange.publish(
        aio_pika.Message(json.dumps(message).encode(), content_type="application/json", delivery_mode=aio_pika.DeliveryMode.PERSISTENT),
        routing_key=routing_key,
    )


async def close_events() -> None:
    if _connection:
        await _connection.close()
