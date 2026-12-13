"""Como se resolve um teste em cada sistema de RPG (o mesmo catálogo de apps/mobile/src/lib/sistemas).

- d20 (D&D 5e, Pathfinder 2e, Tormenta20, sistema próprio): 1d20 + modificador + bónus, com vantagem e desvantagem.
- ordem (Ordem Paranormal): tantos d20 quanto o atributo, fica o maior; atributo 0 = 2d20, fica o menor.
- d100 (Call of Cthulhu 7e): rolar igual ou abaixo do valor, com graus e dados de bónus ou penalização.
- pool (Vampiro V5): N d10, sucesso em 6+, pares de 10 valem mais 2, dados de Fome.
"""
import random
from typing import Literal

from app.services.dice_parser import RollResult, TermResult, attribute_expression, parse_and_roll

Rng = random.Random

ALIASES = {
    "d&d 5e": "dnd5e", "dnd5e": "dnd5e", "d&d": "dnd5e", "dnd": "dnd5e", "dungeons & dragons 5e": "dnd5e",
    "ordem paranormal": "ordem", "ordem-paranormal": "ordem", "ordem": "ordem",
    "pathfinder 2e": "pf2e", "pathfinder": "pf2e", "pf2e": "pf2e",
    "call of cthulhu 7e": "coc7", "call of cthulhu": "coc7", "coc7": "coc7",
    "vampiro: a máscara 5e": "vtm5", "vampiro": "vtm5", "vampire: the masquerade 5e": "vtm5", "vtm5": "vtm5",
    "tormenta20": "t20", "t20": "t20",
}

# Modo de cada sistema; D&D usa a pontuação (3–20) e os outros d20 guardam já o modificador.
MODO = {"dnd5e": "d20", "pf2e": "d20", "t20": "d20", "ordem": "ordem", "coc7": "d100", "vtm5": "pool"}
ESCALA = {"dnd5e": "pontuacao"}


def system_id(nome: str | None) -> str:
    """Id do sistema a partir do nome guardado na ficha; o que não se conhece é um sistema próprio."""
    return ALIASES.get((nome or "").strip().lower(), "proprio")


def _sinal(n: int) -> str:
    return f"+{n}" if n > 0 else f"-{-n}" if n < 0 else ""


def grau_d20(total: int, cd: int, natural: int, graus: bool = False) -> str:
    """Sucesso ou falha contra a CD. Com graus (Pathfinder 2e): ±10 é crítico e o 20/1 natural muda um grau."""
    if not graus:
        return "sucesso" if total >= cd else "falha"
    escada = ["falha_critica", "falha", "sucesso", "sucesso_critico"]
    i = 3 if total >= cd + 10 else 2 if total >= cd else 0 if total <= cd - 10 else 1
    if natural == 20:
        i = min(3, i + 1)
    elif natural == 1:
        i = max(0, i - 1)
    return escada[i]


def lancar_d20(valor: int, bonus: int = 0, escala: Literal["pontuacao", "mod"] = "mod",
              vantagem: str | None = None, cd: int | None = None, graus: bool = False,
              rng: Rng | None = None) -> tuple[RollResult, dict]:
    mod = (valor - 10) // 2 if escala == "pontuacao" else valor
    dado = "2d20kh1" if vantagem == "vantagem" else "2d20kl1" if vantagem == "desvantagem" else "1d20"
    r = parse_and_roll(dado + _sinal(mod + bonus), rng)
    natural = r.terms[0].kept[0]
    res = {"modo": "d20", "natural": natural}
    if cd is not None:
        res |= {"alvo": cd, "grau": grau_d20(r.total, cd, natural, graus)}
    return r, res


def lancar_ordem(valor: int, bonus: int = 0, cd: int | None = None, rng: Rng | None = None) -> tuple[RollResult, dict]:
    r = parse_and_roll(attribute_expression(valor, bonus), rng)
    res: dict = {"modo": "ordem"}
    if cd is not None:
        res |= {"alvo": cd, "grau": "sucesso" if r.total >= cd else "falha"}
    return r, res


def grau_d100(rolado: int, valor: int) -> str:
    if rolado == 1:
        return "critico"
    if rolado == 100 or (valor < 50 and rolado >= 96):
        return "desastre"
    if rolado <= valor // 5:
        return "extremo"
    if rolado <= valor // 2:
        return "dificil"
    return "normal" if rolado <= valor else "falha"


def lancar_d100(valor: int, bonus: int = 0, penalizacao: int = 0, rng: Rng | None = None) -> tuple[RollResult, dict]:
    """Unidades num d10 e as dezenas noutro; cada dado de bónus (penalização) junta uma dezena e fica a melhor (pior)."""
    rng = rng or random.SystemRandom()
    unidades = rng.randint(0, 9)
    liquido = bonus - penalizacao
    dezenas = [rng.randint(0, 9) for _ in range(1 + abs(liquido))]
    valores = [100 if d == 0 and unidades == 0 else d * 10 + unidades for d in dezenas]
    rolado = min(valores) if liquido > 0 else max(valores) if liquido < 0 else valores[0]
    termo = TermResult(expression="1d100", sign=1, rolls=valores, kept=[rolado], value=rolado)
    return RollResult(expression="1d100", total=rolado, terms=[termo]), {
        "modo": "d100", "alvo": valor, "grau": grau_d100(rolado, valor),
    }


def resolver_pool(n: int, fome: int = 0, dificuldade: int = 1, rng: Rng | None = None) -> tuple[RollResult, dict]:
    """Os primeiros dados são os de Fome. Total = sucessos (6+), com +2 por cada par de 10."""
    rng = rng or random.SystemRandom()
    n = max(1, min(n, 30))
    fome = max(0, min(fome, n))
    dificuldade = max(dificuldade, 1)
    dados = [rng.randint(1, 10) for _ in range(n)]
    dados_fome, normais = dados[:fome], dados[fome:]
    dez = dados.count(10)
    pares = dez // 2
    sucessos = sum(1 for d in dados if d >= 6) + 2 * pares
    passou = sucessos >= dificuldade
    if pares and passou:
        grau = "critico_confuso" if 10 in dados_fome else "critico"
    elif passou:
        grau = "sucesso"
    else:
        grau = "falha_bestial" if 1 in dados_fome else "falha"
    termo = TermResult(expression=f"{n - fome}d10", sign=1, rolls=normais, kept=[], value=sucessos)
    termo_fome = TermResult(expression=f"{fome}d10 fome", sign=1, rolls=dados_fome, kept=[], value=0)
    return RollResult(expression=f"{n}d10", total=sucessos, terms=[termo, termo_fome] if fome else [termo]), {
        "modo": "pool", "sucessos": sucessos, "alvo": dificuldade, "grau": grau, "fome": dados_fome,
    }
