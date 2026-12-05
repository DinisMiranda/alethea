import random

import pytest

from app.services.dice_parser import DiceError, attribute_expression, parse_and_roll


def rng():
    return random.Random(42)


def test_expressao_simples_respeita_limites():
    for _ in range(200):
        r = parse_and_roll("2d8+2")
        assert 4 <= r.total <= 18


def test_varios_termos_e_subtracao():
    r = parse_and_roll("3d6 + 1d4 - 1", rng())
    assert r.expression == "3d6+1d4-1"
    assert r.total == sum(t.sign * t.value for t in r.terms)
    assert [t.expression for t in r.terms] == ["3d6", "1d4", "1"]


def test_manter_o_maior():
    r = parse_and_roll("3d20kh1", rng())
    t = r.terms[0]
    assert len(t.rolls) == 3 and t.kept == [max(t.rolls)] and r.total == max(t.rolls)


def test_manter_o_menor():
    r = parse_and_roll("2d20kl1", rng())
    assert r.total == min(r.terms[0].rolls)


@pytest.mark.parametrize("expr", ["", "2d7", "abc", "0d6", "101d6", "2d20kh3", "2d6++3"])
def test_expressoes_invalidas(expr):
    with pytest.raises(DiceError):
        parse_and_roll(expr)


def test_teste_de_pericia_da_ordem_paranormal():
    assert attribute_expression(3, 5) == "3d20kh1+5"
    assert attribute_expression(0, 0) == "2d20kl1"
    assert attribute_expression(2, -1) == "2d20kh1-1"
