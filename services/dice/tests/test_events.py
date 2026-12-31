"""Ligação ao RabbitMQ: o serviço nunca desiste nem falha um lançamento por causa do broker."""
import asyncio
import contextlib
import dataclasses

import pytest

from app.lib import events


class ExchangeQueFalha:
    async def publish(self, *args, **kwargs):
        raise ConnectionError("nó do RabbitMQ em baixo")


class ConnFalsa:
    def __init__(self, falha_canal=False):
        self.falha_canal = falha_canal
        self.fechada = False

    async def channel(self, **kwargs):
        if self.falha_canal:
            raise PermissionError("ACCESS_REFUSED")
        return self

    async def declare_exchange(self, *args, **kwargs):
        return object()

    async def close(self):
        self.fechada = True


@pytest.fixture(autouse=True)
def limpar(monkeypatch):
    monkeypatch.setattr(events, "config", dataclasses.replace(events.config, rabbit_url="amqp://x"))
    monkeypatch.setattr(events, "_exchange", None)
    monkeypatch.setattr(events, "_connection", None)
    monkeypatch.setattr(events, "_tarefa", None)
    monkeypatch.setattr(events, "_subscricoes", [])


def test_publish_nao_falha_o_pedido_se_o_broker_falhar(monkeypatch):
    monkeypatch.setattr(events, "_exchange", ExchangeQueFalha())
    asyncio.run(events.publish("dado.lancado", {"total": 7}))  # não lança


def test_fecha_a_ligacao_se_o_canal_falhar_e_tenta_de_novo():
    ligacoes = [ConnFalsa(falha_canal=True), ConnFalsa()]
    usadas = list(ligacoes)

    async def connect(url):
        return ligacoes.pop(0)

    asyncio.run(events.connect_events(espera=0, connect=connect))
    assert usadas[0].fechada
    assert events._connection is usadas[1]


def test_continua_a_tentar_em_segundo_plano_depois_de_10_falhas():
    chamadas = 0
    boa = ConnFalsa()

    async def connect(url):
        nonlocal chamadas
        chamadas += 1
        if chamadas <= 12:
            raise ConnectionError("recusada")
        return boa

    async def cenario():
        await events.connect_events(espera=0, connect=connect)
        assert events._tarefa is not None  # não desistiu
        await asyncio.wait_for(events._tarefa, 1)

    asyncio.run(cenario())
    assert events._connection is boa


class FilaFalsa:
    def __init__(self):
        self.ligada_a, self.consumidor = [], None

    async def bind(self, exchange, routing_key):
        self.ligada_a.append(routing_key)

    async def consume(self, callback):
        self.consumidor = callback


class Mensagem:
    """Imita o process() do aio_pika: repete uma vez, descarta à segunda."""

    def __init__(self, body, redelivered=False):
        self.body, self.redelivered, self.fim = body, redelivered, None

    @contextlib.asynccontextmanager
    async def process(self, requeue=False, reject_on_redelivered=False):
        try:
            yield
            self.fim = "ack"
        except Exception:
            self.fim = "descartada" if self.redelivered and reject_on_redelivered else "repetir" if requeue else "descartada"
            raise


def test_subscreve_ao_ligar_e_uma_falha_repete_so_uma_vez():
    fila, recebidos = FilaFalsa(), []

    class Conn(ConnFalsa):
        async def declare_queue(self, nome, durable):
            assert (nome, durable) == ("dice.utilizadores", True)
            return fila

    async def handler(evento):
        if evento["payload"]["userId"] == "mau":
            raise RuntimeError("base de dados a mudar de primário")
        recebidos.append(evento["payload"]["userId"])

    async def connect(url):
        return Conn()

    async def cenario():
        events.subscribe("dice.utilizadores", ["utilizador.eliminado"], handler)
        await events.connect_events(espera=0, connect=connect)
        boa = Mensagem(b'{"payload": {"userId": "u1"}}')
        ma = Mensagem(b'{"payload": {"userId": "mau"}}')
        outra_vez = Mensagem(b'{"payload": {"userId": "mau"}}', redelivered=True)
        for m in (boa, ma, outra_vez):
            await fila.consumidor(m)  # nunca lança: o consumidor continua vivo
        return [m.fim for m in (boa, ma, outra_vez)]

    assert asyncio.run(cenario()) == ["ack", "repetir", "descartada"]
    assert fila.ligada_a == ["utilizador.eliminado"]
    assert recebidos == ["u1"]
