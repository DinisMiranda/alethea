import asyncio
from types import SimpleNamespace

import pytest

from app.lib.errors import HttpError
from app.services.dice_service import DiceService


class MemoryRolls:
    def __init__(self):
        self.rows = []

    async def create(self, data):
        self.rows.append({"id": str(len(self.rows) + 1), **data})
        return self.rows[-1]

    async def find_by_id(self, roll_id):
        return next((r for r in self.rows if r["id"] == roll_id), None)

    async def list(self, user_id, campaign_id, limit):
        return [r for r in self.rows if (r["campaignId"] == campaign_id if campaign_id else r["userId"] == user_id)][:limit]


def run(coro):
    return asyncio.run(coro)


user = SimpleNamespace(id="u1", username="tiago", token="t")
membro = SimpleNamespace(id="u2", username="ana", token="t")
estranho = SimpleNamespace(id="u3", username="rui", token="t")


async def member(campaign_id, user_id, token):
    """Campanhas falso: u1 e u2 estão na c1."""
    return campaign_id == "c1" and user_id in ("u1", "u2")


async def no_publish(*_):
    pass


def test_lancamento_numa_campanha_publica_dado_lancado():
    events = []

    async def publish(key, payload):
        events.append((key, payload))

    s = DiceService(MemoryRolls(), None, publish, member=member)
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


def test_lancar_numa_campanha_alheia_da_403():
    s = DiceService(MemoryRolls(), None, no_publish, member=member)
    with pytest.raises(HttpError) as e:
        run(s.roll(estranho, {"expression": "1d20", "campaignId": "c1"}))
    assert e.value.status == 403


def test_ver_lancamento_respeita_dono_e_campanha():
    s = DiceService(MemoryRolls(), None, no_publish, member=member)
    privado = run(s.roll(user, {"expression": "1d6"}))
    da_mesa = run(s.roll(user, {"expression": "1d20", "campaignId": "c1"}))

    assert run(s.get(user, privado["id"]))["id"] == privado["id"]
    assert run(s.get(membro, da_mesa["id"]))["id"] == da_mesa["id"]
    for quem, roll_id in ((membro, privado["id"]), (estranho, da_mesa["id"])):
        with pytest.raises(HttpError) as e:
            run(s.get(quem, roll_id))
        assert e.value.status == 403


def test_historico_da_campanha_so_para_membros():
    s = DiceService(MemoryRolls(), None, no_publish, member=member)
    run(s.roll(user, {"expression": "1d20", "campaignId": "c1"}))
    assert len(run(s.history(membro, "c1", 10))) == 1
    with pytest.raises(HttpError) as e:
        run(s.history(estranho, "c1", 10))
    assert e.value.status == 403
