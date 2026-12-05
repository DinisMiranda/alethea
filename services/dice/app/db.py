from psycopg_pool import AsyncConnectionPool

from app.config import config

pool = AsyncConnectionPool(config.database_url, min_size=1, max_size=10, open=False, kwargs={"autocommit": True})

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
