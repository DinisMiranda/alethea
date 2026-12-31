import asyncio
import logging
import socket
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import config
from app.db import migrate, pool
from app.lib.errors import HttpError, http_error_handler
from app.lib.events import close_events, connect_events, publish, subscribe
from app.lib.logging import log, setup_logging
from app.models.roll_model import FormulaModel, RollModel
from app.routes.api import router
from app.services.dice_service import DiceService

setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await pool.open()
    # No Swarm a base de dados pode estar a arrancar ou a mudar de primário: tenta de novo.
    for tentativa in range(1, 21):
        try:
            await migrate()
            break
        except Exception as exc:
            if tentativa == 20:
                raise
            log(logging.WARNING, "base de dados indisponível, nova tentativa", tentativa=tentativa, err=str(exc))
            await asyncio.sleep(3)
    service = app.state.service = DiceService(RollModel(), FormulaModel(), publish)

    async def utilizador_eliminado(evento: dict) -> None:
        await service.on_user_deleted(evento["payload"]["userId"])

    subscribe("dice.utilizadores", ["utilizador.eliminado"], utilizador_eliminado)
    await connect_events()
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
@app.middleware("http")
async def erro_inesperado(request: Request, call_next):
    """Erros não previstos viram 500 em JSON aqui dentro, para a resposta passar pelo CORS
    (senão o browser mostra "CORS error" em vez do 500). Fica por baixo do CORS porque é registado antes."""
    try:
        return await call_next(request)
    except Exception:
        logging.getLogger("dice").exception("erro inesperado")
        return JSONResponse(status_code=500, content={"message": "Algo correu mal no serviço Dados."})


# A app web chama a API a partir do browser. O token vai no cabeçalho Authorization (sem cookies),
# por isso não há credenciais a partilhar entre origens.
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(config.cors_origins),
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-Id"],
    expose_headers=["X-Request-Id"],
)
app.add_exception_handler(HttpError, http_error_handler)
app.include_router(router)


@app.middleware("http")
async def access_log(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Instance"] = socket.gethostname()  # réplica que respondeu (demonstração de escala)
    if request.url.path not in ("/health", "/live"):
        log(logging.INFO, "pedido", method=request.method, url=request.url.path, status=response.status_code,
            responseTime=round((time.perf_counter() - start) * 1000, 1), requestId=request.headers.get("x-request-id"))
    return response


@app.get("/live", include_in_schema=False)
async def live():
    """Liveness do healthcheck do Docker: não depende da base de dados."""
    return {"status": "ok"}


@app.get("/health", include_in_schema=False)
async def health():
    try:
        async with pool.connection() as conn:
            await conn.execute("SELECT 1")
        return {"status": "ok", "service": "dice"}
    except Exception:
        return JSONResponse(status_code=503, content={"status": "degraded", "service": "dice"})
