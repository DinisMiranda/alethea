"""Camada de rotas + controladores do serviço Dados (FastAPI junta as duas pela injeção de dependências)."""
from fastapi import APIRouter, Depends, Query, Request, Response

from app.controllers.schemas import FormulaIn, FormulaPatch, RollIn
from app.lib.auth import CurrentUser, require_user

router = APIRouter(prefix="/api/dice", tags=["Dados"])


def service(request: Request):
    return request.app.state.service


@router.post("/rolls", status_code=201, summary="Lançar dados (livre, fórmula ou a partir da ficha)")
async def roll(body: RollIn, user: CurrentUser = Depends(require_user), s=Depends(service)):
    data = body.model_dump()
    if data.get("campaignId"):
        data["campaignId"] = str(data["campaignId"])
    return await s.roll(user, data)


@router.get("/rolls", summary="Histórico: os meus lançamentos ou os de uma campanha")
async def history(campaignId: str | None = None, limit: int = Query(default=30, ge=1, le=200), user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.history(user, campaignId, limit)


@router.get("/rolls/{roll_id}", summary="Ver um lançamento (meu ou de uma campanha onde estou)")
async def get_roll(roll_id: str, user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.get(user, roll_id)


@router.delete("/rolls/{roll_id}", status_code=204, summary="Apagar um lançamento meu")
async def delete_roll(roll_id: str, user: CurrentUser = Depends(require_user), s=Depends(service)):
    await s.delete_roll(user, roll_id)
    return Response(status_code=204)


@router.get("/formulas", summary="As minhas fórmulas", tags=["Fórmulas"])
async def list_formulas(characterId: str | None = None, user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.list_formulas(user, characterId)


@router.post("/formulas", status_code=201, summary="Guardar fórmula", tags=["Fórmulas"])
async def create_formula(body: FormulaIn, user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.create_formula(user, body.model_dump())


@router.get("/formulas/{formula_id}", summary="Ver fórmula", tags=["Fórmulas"])
async def get_formula(formula_id: str, user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.get_formula(user, formula_id)


@router.patch("/formulas/{formula_id}", summary="Editar fórmula", tags=["Fórmulas"])
async def update_formula(formula_id: str, body: FormulaPatch, user: CurrentUser = Depends(require_user), s=Depends(service)):
    return await s.update_formula(user, formula_id, body.model_dump(exclude_none=True))


@router.delete("/formulas/{formula_id}", status_code=204, summary="Apagar fórmula", tags=["Fórmulas"])
async def delete_formula(formula_id: str, user: CurrentUser = Depends(require_user), s=Depends(service)):
    await s.delete_formula(user, formula_id)
    return Response(status_code=204)
