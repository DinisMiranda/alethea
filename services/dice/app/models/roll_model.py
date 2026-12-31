"""Camada de modelo: acesso à base de dados dos lançamentos e fórmulas."""
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from app.db import pool

ROLL = """id::text, user_id::text AS "userId", username, campaign_id::text AS "campaignId",
          character_id AS "characterId", label, expression, total, detail, created_at AS "createdAt" """
FORMULA = """id::text, user_id::text AS "userId", character_id AS "characterId", name, versions,
             created_at AS "createdAt", updated_at AS "updatedAt" """


class RollModel:
    async def create(self, data: dict) -> dict:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                f"""INSERT INTO rolls (user_id, username, campaign_id, character_id, label, expression, total, detail)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING {ROLL}""",
                (data["userId"], data["username"], data.get("campaignId"), data.get("characterId"), data.get("label"),
                 data["expression"], data["total"], Jsonb(data["detail"])),
            )
            return await cur.fetchone()

    async def find_by_id(self, roll_id: str) -> dict | None:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(f"SELECT {ROLL} FROM rolls WHERE id = %s", (roll_id,))
            return await cur.fetchone()

    async def list(self, user_id: str, campaign_id: str | None, limit: int) -> list[dict]:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            if campaign_id:
                await cur.execute(f"SELECT {ROLL} FROM rolls WHERE campaign_id = %s ORDER BY created_at DESC LIMIT %s", (campaign_id, limit))
            else:
                await cur.execute(f"SELECT {ROLL} FROM rolls WHERE user_id = %s ORDER BY created_at DESC LIMIT %s", (user_id, limit))
            return await cur.fetchall()

    async def delete(self, roll_id: str) -> bool:
        async with pool.connection() as conn:
            cur = await conn.execute("DELETE FROM rolls WHERE id = %s", (roll_id,))
            return cur.rowcount > 0

    async def delete_by_user(self, user_id: str) -> None:
        async with pool.connection() as conn:
            await conn.execute("DELETE FROM rolls WHERE user_id = %s", (user_id,))


class FormulaModel:
    async def list(self, user_id: str, character_id: str | None) -> list[dict]:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                f"SELECT {FORMULA} FROM formulas WHERE user_id = %s AND (%s::text IS NULL OR character_id = %s) ORDER BY name",
                (user_id, character_id, character_id),
            )
            return await cur.fetchall()

    async def find_by_id(self, formula_id: str) -> dict | None:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(f"SELECT {FORMULA} FROM formulas WHERE id = %s", (formula_id,))
            return await cur.fetchone()

    async def create(self, user_id: str, data: dict) -> dict:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                f"INSERT INTO formulas (user_id, character_id, name, versions) VALUES (%s,%s,%s,%s) RETURNING {FORMULA}",
                (user_id, data.get("characterId"), data["name"], Jsonb(data["versions"])),
            )
            return await cur.fetchone()

    async def update(self, formula_id: str, data: dict) -> dict | None:
        async with pool.connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                f"""UPDATE formulas SET name = COALESCE(%s, name), versions = COALESCE(%s, versions), updated_at = now()
                    WHERE id = %s RETURNING {FORMULA}""",
                (data.get("name"), Jsonb(data["versions"]) if data.get("versions") else None, formula_id),
            )
            return await cur.fetchone()

    async def delete(self, formula_id: str) -> bool:
        async with pool.connection() as conn:
            cur = await conn.execute("DELETE FROM formulas WHERE id = %s", (formula_id,))
            return cur.rowcount > 0

    async def delete_by_user(self, user_id: str) -> None:
        async with pool.connection() as conn:
            await conn.execute("DELETE FROM formulas WHERE user_id = %s", (user_id,))
