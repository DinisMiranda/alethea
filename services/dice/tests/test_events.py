"""Ligação ao RabbitMQ: o serviço nunca desiste nem falha um lançamento por causa do broker."""
import asyncio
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
