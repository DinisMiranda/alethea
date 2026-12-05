from uuid import UUID

from pydantic import BaseModel, Field


class RollIn(BaseModel):
    expression: str | None = Field(default=None, max_length=120, examples=["2d8+2"])
    label: str | None = Field(default=None, max_length=80, examples=["Decadência · Normal"])
    campaignId: UUID | None = None
    characterId: str | None = Field(default=None, max_length=40)
    attribute: str | None = Field(default=None, max_length=12, description="Para lançar a partir da ficha, ex.: AGI")
    skill: str | None = Field(default=None, max_length=40, examples=["Percepção"])


class FormulaIn(BaseModel):
    name: str = Field(min_length=1, max_length=80, examples=["Decadência"])
    versions: dict[str, str] = Field(min_length=1, examples=[{"Normal": "2d8+2", "Discente": "3d8+3", "Verdadeiro": "8d8+8"}])
    characterId: str | None = Field(default=None, max_length=40)


class FormulaPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    versions: dict[str, str] | None = None
