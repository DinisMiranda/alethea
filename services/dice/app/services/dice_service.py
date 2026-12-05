"""Regras de negócio dos lançamentos e fórmulas."""
import httpx

from app.config import config
from app.lib.errors import HttpError
from app.services.dice_parser import DiceError, attribute_expression, parse_and_roll


async def fetch_sheet_values(character_id: str, attribute: str, skill: str | None, token: str) -> tuple[int, int]:
    """Chamada síncrona (GraphQL) ao serviço Personagens: só o atributo e o bónus da perícia."""
    query = "query($id: ID!, $a: String!, $s: String!) { character(id: $id) { attribute(nome: $a) skill(nome: $s) { bonus } } }"
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            res = await client.post(
                f"{config.characters_url}/api/characters/graphql",
                json={"query": query, "variables": {"id": character_id, "a": attribute, "s": skill or ""}},
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError:
        raise HttpError(503, "O serviço de personagens não está disponível. Os lançamentos livres continuam a funcionar.")
    character = (res.json().get("data") or {}).get("character")
    if not character or character.get("attribute") is None:
        raise HttpError(404, "Não encontrei esse atributo na ficha.")
    bonus = (character.get("skill") or {}).get("bonus", 0)
    return character["attribute"], bonus


async def is_member(campaign_id: str, user_id: str, token: str) -> bool:
    """Chamada síncrona ao serviço Campanhas: confirma se o utilizador pertence à campanha."""
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            res = await client.get(
                f"{config.campaigns_url}/api/campaigns/{campaign_id}/members/{user_id}",
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError:
        raise HttpError(503, "O serviço de campanhas não está disponível. Tenta daqui a pouco.")
    if res.status_code in (403, 404):
        return False
    if res.status_code != 200:
        raise HttpError(502, "Não foi possível confirmar a campanha.")
    return True


class DiceService:
    def __init__(self, rolls, formulas, publish, sheet=fetch_sheet_values, member=is_member):
        self.rolls, self.formulas, self.publish, self.sheet, self.member = rolls, formulas, publish, sheet, member

    async def _require_member(self, user, campaign_id: str) -> None:
        if not await self.member(campaign_id, user.id, user.token):
            raise HttpError(403, "Não fazes parte desta campanha.")

    async def roll(self, user, data: dict) -> dict:
        expression = data.get("expression")
        label = data.get("label")
        if data.get("campaignId"):
            await self._require_member(user, data["campaignId"])
        if data.get("characterId") and data.get("attribute"):
            value, bonus = await self.sheet(data["characterId"], data["attribute"], data.get("skill"), user.token)
            expression = attribute_expression(value, bonus)
            label = label or data.get("skill") or data["attribute"]
        if not expression:
            raise HttpError(400, "Indica uma expressão ou um atributo da ficha.")
        try:
            result = parse_and_roll(expression)
        except DiceError as exc:
            raise HttpError(400, str(exc))
        saved = await self.rolls.create({
            "userId": user.id, "username": user.username, "campaignId": data.get("campaignId"),
            "characterId": data.get("characterId"), "label": label, "expression": result.expression,
            "total": result.total, "detail": result.as_dict(),
        })
        if data.get("campaignId"):
            await self.publish("dado.lancado", {
                "campaignId": data["campaignId"], "userId": user.id, "username": user.username,
                "label": label, "expression": result.expression, "total": result.total,
            })
        return saved

    async def _find(self, roll_id: str) -> dict:
        roll = await self.rolls.find_by_id(roll_id)
        if not roll:
            raise HttpError(404, "Lançamento não encontrado.")
        return roll

    async def get(self, user, roll_id: str) -> dict:
        """Quem lançou vê sempre; os outros só se o lançamento for de uma campanha onde estão."""
        roll = await self._find(roll_id)
        if roll["userId"] == user.id:
            return roll
        if not roll.get("campaignId"):
            raise HttpError(403, "Este lançamento não é teu.")
        await self._require_member(user, roll["campaignId"])
        return roll

    async def history(self, user, campaign_id: str | None, limit: int) -> list[dict]:
        if campaign_id:
            await self._require_member(user, campaign_id)
        return await self.rolls.list(user.id, campaign_id, limit)

    async def delete_roll(self, user, roll_id: str) -> None:
        roll = await self._find(roll_id)
        if roll["userId"] != user.id:
            raise HttpError(403, "Só podes apagar os teus lançamentos.")
        await self.rolls.delete(roll_id)

    def _validate_versions(self, versions: dict) -> None:
        for name, expr in versions.items():
            try:
                parse_and_roll(expr)
            except DiceError as exc:
                raise HttpError(400, f"A versão '{name}' tem um erro: {exc}")

    async def list_formulas(self, user, character_id):
        return await self.formulas.list(user.id, character_id)

    async def get_formula(self, user, formula_id):
        f = await self.formulas.find_by_id(formula_id)
        if not f:
            raise HttpError(404, "Fórmula não encontrada.")
        if f["userId"] != user.id:
            raise HttpError(403, "Esta fórmula não é tua.")
        return f

    async def create_formula(self, user, data):
        self._validate_versions(data["versions"])
        return await self.formulas.create(user.id, data)

    async def update_formula(self, user, formula_id, data):
        await self.get_formula(user, formula_id)
        if data.get("versions"):
            self._validate_versions(data["versions"])
        return await self.formulas.update(formula_id, data)

    async def delete_formula(self, user, formula_id):
        await self.get_formula(user, formula_id)
        await self.formulas.delete(formula_id)
