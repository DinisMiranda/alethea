import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.db import migrate, pool
from app.lib.errors import HttpError, http_error_handler
from app.lib.events import close_events, connect_events, publish
from app.lib.logging import log, setup_logging
from app.models.roll_model import FormulaModel, RollModel
from app.routes.api import router
from app.services.dice_service import DiceService

setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await pool.open()
    await migrate()
    await connect_events()
    app.state.service = DiceService(RollModel(), FormulaModel(), publish)
    log(logging.INFO, "dice pronto")
    yield
    await close_events()
    await pool.close()


app = FastAPI(
    title="Alethea · Dados",
    version="0.1.0",
    description="Lançamento de dados, fórmulas guardadas e histórico. Serviço em Python (FastAPI) + PostgreSQL.",
    docs_url="/api/dice/docs",
    openapi_url="/api/dice/openapi.json",
    lifespan=lifespan,
)
app.add_exception_handler(HttpError, http_error_handler)
app.include_router(router)


@app.middleware("http")
async def access_log(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    if request.url.path != "/health":
        log(logging.INFO, "pedido", method=request.method, url=request.url.path, status=response.status_code,
            responseTime=round((time.perf_counter() - start) * 1000, 1), requestId=request.headers.get("x-request-id"))
    return response


@app.get("/health", include_in_schema=False)
async def health():
    try:
        async with pool.connection() as conn:
            await conn.execute("SELECT 1")
        return {"status": "ok", "service": "dice"}
    except Exception:
        return JSONResponse(status_code=503, content={"status": "degraded", "service": "dice"})
