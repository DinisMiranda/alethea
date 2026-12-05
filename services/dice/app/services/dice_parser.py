"""
Interpretador de expressões de dados.

Aceita termos somados ou subtraídos:
  2d8+2       dois d8 mais 2
  3d6+1d4-1   vários grupos de dados
  d20         um d20
  2d20kh1+5   dois d20, fica o mais alto (vantagem / atributo da Ordem Paranormal)
  2d20kl1     dois d20, fica o mais baixo (atributo a 0)
"""
import random
import re
from dataclasses import dataclass, field

TERM = re.compile(r"([+-]?)(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))", re.IGNORECASE)
MAX_DICE = 100
ALLOWED_SIDES = {2, 3, 4, 6, 8, 10, 12, 20, 100}


class DiceError(ValueError):
    pass


@dataclass
class TermResult:
    expression: str
    sign: int
    rolls: list[int] = field(default_factory=list)
    kept: list[int] = field(default_factory=list)
    value: int = 0


@dataclass
class RollResult:
    expression: str
    total: int
    terms: list[TermResult]

    def as_dict(self) -> dict:
        return {
            "expression": self.expression,
            "total": self.total,
            "terms": [t.__dict__ for t in self.terms],
        }


def parse_and_roll(expression: str, rng: random.Random | None = None) -> RollResult:
    rng = rng or random.SystemRandom()
    expr = expression.replace(" ", "").lower()
    if not expr:
        raise DiceError("Escreve uma expressão, por exemplo 1d20+3.")

    pos, terms = 0, []
    while pos < len(expr):
        m = TERM.match(expr, pos)
        if not m or m.end() == pos or (terms and not m.group(1)):
            raise DiceError(f"Não percebi a expressão perto de '{expr[pos:pos + 6]}'.")
        sign = -1 if m.group(1) == "-" else 1
        count, sides, keep, keep_n, const = m.group(2), m.group(3), m.group(4), m.group(5), m.group(6)
        text = m.group(0).lstrip("+-")
        if const is not None:
            terms.append(TermResult(text, sign, value=int(const)))
        else:
            n, s = int(count or 1), int(sides)
            if not 1 <= n <= MAX_DICE:
                raise DiceError(f"Podes lançar entre 1 e {MAX_DICE} dados de cada vez.")
            if s not in ALLOWED_SIDES:
                validos = ", ".join(f"d{x}" for x in sorted(ALLOWED_SIDES))
                raise DiceError(f"O d{s} não existe. Usa {validos}.")
            rolls = [rng.randint(1, s) for _ in range(n)]
            kept = rolls
            if keep:
                k = int(keep_n)
                if not 1 <= k <= n:
                    raise DiceError("O número de dados a manter tem de estar entre 1 e o número de dados.")
                kept = sorted(rolls, reverse=keep == "kh")[:k]
            terms.append(TermResult(text, sign, rolls=rolls, kept=kept, value=sum(kept)))
        pos = m.end()

    total = sum(t.sign * t.value for t in terms)
    return RollResult(expression=expr, total=total, terms=terms)


def attribute_expression(attribute: int, bonus: int = 0) -> str:
    """Teste de perícia da Ordem Paranormal: tantos d20 como o atributo, fica o maior; atributo 0 = 2d20, fica o menor."""
    dice = f"{attribute}d20kh1" if attribute > 0 else "2d20kl1"
    return dice + (f"+{bonus}" if bonus > 0 else f"-{-bonus}" if bonus < 0 else "")
