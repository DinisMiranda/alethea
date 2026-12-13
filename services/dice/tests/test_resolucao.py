"""Regras de teste por sistema. Os números seguem os livros (confirmar): D&D 5e SRD 5.2, PF2e Remaster,
Call of Cthulhu 7e, Vampiro V5 e Ordem Paranormal."""
import pytest

from app.services.resolucao import (
    grau_d100, grau_d20, resolver_pool, system_id, lancar_d100, lancar_d20, lancar_ordem,
)


class Fixo:
    """rng falso: devolve os valores pela ordem dada (randint ignora os limites)."""
    def __init__(self, *valores):
        self.valores = list(valores)

    def randint(self, a, b):
        v = self.valores.pop(0)
        assert a <= v <= b, (a, v, b)
        return v


def test_system_id_aceita_nomes_e_aliases():
    assert system_id("D&D 5e") == "dnd5e"
    assert system_id("Ordem Paranormal") == "ordem"
    assert system_id("ordem-paranormal") == "ordem"
    assert system_id("Vampiro: A Máscara 5e") == "vtm5"
    assert system_id("Call of Cthulhu 7e") == "coc7"
    assert system_id("Pathfinder 2e") == "pf2e"
    assert system_id("Tormenta20") == "t20"
    assert system_id("Mausritter") == "proprio"
    assert system_id(None) == "proprio"


def test_dnd_usa_o_modificador_da_pontuacao():
    # A Maren: DES 16 (+3) e Furtividade +7 → 1d20+10, e não 16d20kh1+7
    r, res = lancar_d20(16, 7, escala="pontuacao", rng=Fixo(12))
    assert r.expression == "1d20+10" and r.total == 22
    assert res["modo"] == "d20" and res["natural"] == 12


def test_d20_com_vantagem_e_desvantagem():
    r, _ = lancar_d20(3, 2, escala="mod", vantagem="vantagem", rng=Fixo(4, 17))
    assert r.expression == "2d20kh1+5" and r.total == 22
    r, _ = lancar_d20(3, 2, escala="mod", vantagem="desvantagem", rng=Fixo(4, 17))
    assert r.expression == "2d20kl1+5" and r.total == 9


def test_d20_contra_cd():
    _, res = lancar_d20(0, 5, escala="mod", cd=15, rng=Fixo(10))
    assert res["grau"] == "sucesso" and res["alvo"] == 15
    _, res = lancar_d20(0, 5, escala="mod", cd=16, rng=Fixo(10))
    assert res["grau"] == "falha"


def test_graus_do_pathfinder():
    assert grau_d20(25, 15, natural=10, graus=True) == "sucesso_critico"     # +10 sobre a CD
    assert grau_d20(5, 15, natural=3, graus=True) == "falha_critica"          # −10
    assert grau_d20(16, 15, natural=20, graus=True) == "sucesso_critico"      # 20 natural sobe um grau
    assert grau_d20(14, 15, natural=1, graus=True) == "falha_critica"         # 1 natural desce um grau
    assert grau_d20(15, 15, natural=10, graus=False) == "sucesso"


def test_ordem_mantem_a_regra_atual():
    r, res = lancar_ordem(3, 5, rng=Fixo(4, 15, 9))
    assert r.expression == "3d20kh1+5" and r.total == 20 and res["modo"] == "ordem"
    r, _ = lancar_ordem(0, 0, rng=Fixo(4, 15))
    assert r.expression == "2d20kl1" and r.total == 4


@pytest.mark.parametrize("rolado, valor, grau", [
    (1, 60, "critico"),
    (12, 60, "extremo"),     # ≤ 60/5
    (13, 60, "dificil"),     # ≤ 60/2
    (30, 60, "dificil"),
    (31, 60, "normal"),
    (60, 60, "normal"),
    (61, 60, "falha"),
    (100, 60, "desastre"),
    (96, 45, "desastre"),    # valor < 50: 96–100 é desastre
    (96, 60, "falha"),
])
def test_graus_do_d100(rolado, valor, grau):
    assert grau_d100(rolado, valor) == grau


def test_d100_com_dados_de_bonus_fica_com_a_menor_dezena():
    # unidades 3; dezenas 7 e 2 → com bónus fica 23
    r, res = lancar_d100(50, bonus=1, rng=Fixo(3, 7, 2))
    assert r.total == 23 and res["grau"] == "dificil"
    r, res = lancar_d100(50, penalizacao=1, rng=Fixo(3, 7, 2))
    assert r.total == 73 and res["grau"] == "falha"


def test_d100_00_e_0_e_cem():
    r, res = lancar_d100(50, rng=Fixo(0, 0))
    assert r.total == 100 and res["grau"] == "desastre"


def test_pool_conta_sucessos_e_pares_de_dez():
    # 5 dados, sem Fome: 10, 10, 7, 3, 1 → 3 sucessos + 2 pelo par = 5, crítico
    r, res = resolver_pool(5, fome=0, dificuldade=3, rng=Fixo(10, 10, 7, 3, 1))
    assert r.total == 5 and res["sucessos"] == 5 and res["grau"] == "critico"


def test_pool_com_fome_critico_confuso_e_falha_bestial():
    # 4 dados, 2 de Fome (os primeiros): Fome 10, normal 10 → crítico confuso
    _, res = resolver_pool(4, fome=2, dificuldade=2, rng=Fixo(10, 2, 10, 5))
    assert res["grau"] == "critico_confuso" and res["fome"] == [10, 2]
    # falha com um 1 num dado de Fome → falha bestial
    _, res = resolver_pool(3, fome=1, dificuldade=2, rng=Fixo(1, 6, 3))
    assert res["grau"] == "falha_bestial"


def test_pool_limita_a_fome_ao_numero_de_dados():
    _, res = resolver_pool(2, fome=5, dificuldade=1, rng=Fixo(7, 8))
    assert len(res["fome"]) == 2


def test_pool_dificuldade_minima_e_termos_separados():
    r, res = resolver_pool(5, fome=2, dificuldade=0, rng=Fixo(1, 2, 3, 4, 5))
    assert res["alvo"] == 1 and res["grau"] == "falha_bestial"
    assert r.terms[0].expression == "3d10" and len(r.terms[0].rolls) == 3
