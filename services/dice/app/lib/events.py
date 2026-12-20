"""Publicação de eventos no RabbitMQ (exchange topic alethea.events)."""
import asyncio
import json
import logging
from datetime import datetime, timezone

import aio_pika

from app.config import config
from app.lib.logging import log

EXCHANGE = "alethea.events"
_exchange: aio_pika.abc.AbstractExchange | None = None
_connection = None
_tarefa: asyncio.Task | None = None


async def _ligar_uma_vez(connect=aio_pika.connect_robust) -> None:
    """Liga e declara a exchange. Se a declaração falhar, fecha a ligação em vez de a deixar aberta."""
    global _exchange, _connection
    conn = await connect(config.rabbit_url)
    try:
        channel = await conn.channel(publisher_confirms=True)
        exchange = await channel.declare_exchange(EXCHANGE, aio_pika.ExchangeType.TOPIC, durable=True)
    except Exception:
        await conn.close()
        raise
    _connection, _exchange = conn, exchange


async def _ligar_ate_conseguir(tentativas: float, espera: float, connect=aio_pika.connect_robust) -> bool:
    tentativa = 0
    while tentativa < tentativas:
        tentativa += 1
        try:
            await _ligar_uma_vez(connect)
            log(logging.INFO, "ligado ao RabbitMQ")
            return True
        except Exception as exc:
            log(logging.WARNING, "RabbitMQ indisponível, nova tentativa", tentativa=tentativa, err=str(exc))
            await asyncio.sleep(espera)
    return False


async def connect_events(espera: float = 3, connect=aio_pika.connect_robust) -> None:
    """Liga no arranque (até 10 tentativas); se não conseguir, continua a tentar em segundo plano.

    Depois de ligado, o connect_robust volta a ligar sozinho quando a ligação cai (por exemplo,
    quando um nó do cluster RabbitMQ falha).
    """
    global _tarefa
    if not config.rabbit_url:
        return
    if not await _ligar_ate_conseguir(10, espera, connect):
        _tarefa = asyncio.create_task(_ligar_ate_conseguir(float("inf"), espera, connect))


async def publish(routing_key: str, payload: dict) -> None:
    message = {"type": routing_key, "at": datetime.now(timezone.utc).isoformat(), "payload": payload}
    if _exchange is None:
        log(logging.INFO, "evento (sem broker)", event=routing_key)
        return
    try:
        await _exchange.publish(
            aio_pika.Message(json.dumps(message).encode(), content_type="application/json", delivery_mode=aio_pika.DeliveryMode.PERSISTENT),
            routing_key=routing_key,
        )
    except Exception as exc:  # um lançamento não falha por o broker estar a mudar de nó
        log(logging.WARNING, "evento não publicado", event=routing_key, err=str(exc))


async def close_events() -> None:
    if _tarefa:
        _tarefa.cancel()
    if _connection:
        await _connection.close()
