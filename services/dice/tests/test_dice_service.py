import asyncio
from types import SimpleNamespace

import pytest

from app.lib.errors import HttpError
from app.services.dice_service import DiceService


class MemoryRolls:
    def __init__(self):
        self.rows = []

    async def create(self, data):
        self.rows.append(data)
        return {"id": str(len(self.rows)), **data}


def run(coro):
    return asyncio.run(coro)


user = SimpleNamespace(id="u1", username="tiago", token="t")


def test_lancamento_numa_campanha_publica_dado_lancado():
    events = []

    async def publish(key, payload):
        events.append((key, payload))

    s = DiceService(MemoryRolls(), None, publish)
    res = run(s.roll(user, {"expression": "1d20+3", "campaignId": "c1"}))
    assert 4 <= res["total"] <= 23
    assert events[0][0] == "dado.lancado" and events[0][1]["campaignId"] == "c1"


def test_lancamento_da_ficha_usa_atributo_e_bonus():
    async def sheet(character_id, attribute, skill, token):
        return 2, 5

    async def publish(*_):
        pass

    s = DiceService(MemoryRolls(), None, publish, sheet=sheet)
    res = run(s.roll(user, {"characterId": "c9", "attribute": "PRE", "skill": "Percepção"}))
    assert res["expression"] == "2d20kh1+5" and res["label"] == "Percepção"


def test_expressao_invalida_da_400():
    async def publish(*_):
        pass

    s = DiceService(MemoryRolls(), None, publish)
    with pytest.raises(HttpError) as e:
        run(s.roll(user, {"expression": "2d7"}))
    assert e.value.status == 400
