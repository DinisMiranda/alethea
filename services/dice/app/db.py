from psycopg_pool import AsyncConnectionPool
from psycopg_pool import base as _pool_base

from app.config import config

# Depois de uma troca de primário (Patroni), o pool tenta voltar a ligar com espera exponencial
# (1 s, 2 s, 4 s, 8 s…). Uma falha de 10 s deixava a réplica sem base de dados mais 15 s.
# Com espera constante de ~1 s, recupera logo que o novo primário aceita ligações.
if hasattr(_pool_base, "AttemptWithBackoff"):
    _pool_base.AttemptWithBackoff.DELAY_BACKOFF = 1.0

# Keepalive e tcp_user_timeout: se o primário desaparecer sem fechar a ligação (failover), o
# socket morto é detetado em segundos em vez de prender a ligação (e o pool) indefinidamente.
pool = AsyncConnectionPool(
    config.database_url,
    min_size=1,
    max_size=10,
    timeout=5,
    open=False,
    check=AsyncConnectionPool.check_connection,
    kwargs={
        "autocommit": True,
        "connect_timeout": 5,
        "keepalives": 1,
        "keepalives_idle": 5,
        "keepalives_interval": 2,
        "keepalives_count": 2,
        "tcp_user_timeout": 5000,
        "options": "-c statement_timeout=10000",
    },
)

SCHEMA = """
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS rolls (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL,
    username     VARCHAR(32),
    campaign_id  UUID,
    character_id VARCHAR(40),
    label        VARCHAR(80),
    expression   VARCHAR(120) NOT NULL,
    total        INTEGER     NOT NULL,
    detail       JSONB       NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rolls_campaign ON rolls (campaign_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rolls_user ON rolls (user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS formulas (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL,
    character_id VARCHAR(40),
    name         VARCHAR(80) NOT NULL,
    versions     JSONB       NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
"""


async def migrate() -> None:
    async with pool.connection() as conn:
        await conn.execute(SCHEMA)
