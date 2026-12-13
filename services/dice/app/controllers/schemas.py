from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class RollIn(BaseModel):
    expression: str | None = Field(default=None, max_length=120, examples=["2d8+2"])
    label: str | None = Field(default=None, max_length=80, examples=["Decadência · Normal"])
    campaignId: UUID | None = None
    characterId: str | None = Field(default=None, max_length=40)
    attribute: str | None = Field(default=None, max_length=12, description="Para lançar a partir da ficha, ex.: AGI")
    skill: str | None = Field(default=None, max_length=60, examples=["Percepção"])
    mode: Literal["d20", "d100", "pool", "ordem"] | None = Field(
        default=None, description="Só para fichas de sistema próprio; nos outros sistemas a regra vem do sistema da ficha.")
    difficulty: int | None = Field(default=None, ge=0, le=60, description="CD/DT (d20, ordem) ou sucessos precisos (pool)")
    advantage: Literal["vantagem", "desvantagem"] | None = None
    bonusDice: int = Field(default=0, ge=0, le=2, description="Call of Cthulhu: dados de bónus")
    penaltyDice: int = Field(default=0, ge=0, le=2, description="Call of Cthulhu: dados de penalização")
    hunger: int | None = Field(default=None, ge=0, le=5, description="Vampiro: dados de Fome (por omissão, a Fome da ficha)")


class FormulaIn(BaseModel):
    name: str = Field(min_length=1, max_length=80, examples=["Decadência"])
    versions: dict[str, str] = Field(min_length=1, examples=[{"Normal": "2d8+2", "Discente": "3d8+3", "Verdadeiro": "8d8+8"}])
    characterId: str | None = Field(default=None, max_length=40)


class FormulaPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    versions: dict[str, str] | None = None
