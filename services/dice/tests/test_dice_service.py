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
        return {"valor": 2, "bonus": 5, "system": "Ordem Paranormal"}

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


def _servico(system, valor, bonus, **ficha):
    async def sheet(character_id, attribute, skill, token):
        return {"valor": valor, "bonus": bonus, "system": system, **ficha}

    return DiceService(MemoryRolls(), None, no_publish, sheet=sheet, member=member)


def test_dnd_usa_1d20_com_o_modificador_e_nao_a_regra_de_ordem():
    # Maren: DES 16 (+3) e Furtividade com especialização (+4): o bónus guardado é só a proficiência
    res = run(_servico("D&D 5e", 16, 4).roll(user, {"characterId": "m1", "attribute": "DES", "skill": "Furtividade", "difficulty": 15}))
    assert res["expression"] == "1d20+7"
    assert res["detail"]["resultado"]["modo"] == "d20" and res["detail"]["resultado"]["grau"] in ("sucesso", "falha")


def test_dnd_com_vantagem():
    res = run(_servico("D&D 5e", 14, 2).roll(user, {"characterId": "m1", "attribute": "FOR", "advantage": "vantagem"}))
    assert res["expression"] == "2d20kh1+4"


def test_vampiro_lanca_pool_de_d10_com_fome():
    res = run(_servico("Vampiro: A Máscara 5e", 3, 2).roll(user, {"characterId": "v1", "attribute": "Destreza", "skill": "Furtividade", "hunger": 2}))
    r = res["detail"]["resultado"]
    assert res["expression"] == "5d10" and r["modo"] == "pool" and len(r["fome"]) == 2
    assert res["total"] == r["sucessos"]


def test_cthulhu_testa_a_percentagem_da_pericia():
    res = run(_servico("Call of Cthulhu 7e", 60, 45).roll(user, {"characterId": "k1", "attribute": "INT", "skill": "Biblioteca"}))
    r = res["detail"]["resultado"]
    assert r["modo"] == "d100" and r["alvo"] == 45 and 1 <= res["total"] <= 100


def test_sistema_proprio_usa_o_modo_pedido():
    res = run(_servico("Mausritter", 2, 1).roll(user, {"characterId": "p1", "attribute": "FOR", "mode": "ordem"}))
    assert res["expression"] == "2d20kh1+1"
    res = run(_servico("Mausritter", 2, 1).roll(user, {"characterId": "p1", "attribute": "FOR"}))
    assert res["expression"] == "1d20+3"


def test_o_modo_pedido_nao_muda_a_regra_de_um_sistema_conhecido():
    res = run(_servico("D&D 5e", 10, 0).roll(user, {"characterId": "m1", "attribute": "FOR", "mode": "ordem"}))
    assert res["expression"] == "1d20"


def test_atributo_absurdo_da_400_e_nao_500():
    with pytest.raises(HttpError) as e:
        run(_servico("Ordem Paranormal", 500, 0).roll(user, {"characterId": "o1", "attribute": "AGI"}))
    assert e.value.status == 400


def test_so_se_lanca_com_as_proprias_fichas():
    with pytest.raises(HttpError) as e:
        run(_servico("D&D 5e", 10, 0, ownerId="u2").roll(user, {"characterId": "m1", "attribute": "FOR"}))
    assert e.value.status == 403


def test_ficha_de_outra_campanha_da_400():
    with pytest.raises(HttpError) as e:
        run(_servico("D&D 5e", 10, 0, ownerId="u1", campaignId="c2").roll(user, {"characterId": "m1", "attribute": "FOR", "campaignId": "c1"}))
    assert e.value.status == 400


def test_vampiro_usa_a_fome_da_ficha_por_omissao():
    res = run(_servico("Vampiro: A Máscara 5e", 3, 1, fome=3).roll(user, {"characterId": "v1", "attribute": "Destreza"}))
    assert len(res["detail"]["resultado"]["fome"]) == 3
    res = run(_servico("Vampiro: A Máscara 5e", 3, 1, fome=3).roll(user, {"characterId": "v1", "attribute": "Destreza", "hunger": 0}))
    assert res["detail"]["resultado"]["fome"] == []


def test_conta_eliminada_apaga_os_lancamentos_e_as_formulas_so_dessa_pessoa():
    class Tabela:
        def __init__(self):
            self.donos = ["u1", "u2", "u1"]

        async def delete_by_user(self, user_id):
            self.donos = [d for d in self.donos if d != user_id]

    rolls, formulas = Tabela(), Tabela()
    run(DiceService(rolls, formulas, no_publish).on_user_deleted("u1"))
    assert rolls.donos == ["u2"]
    assert formulas.donos == ["u2"]
