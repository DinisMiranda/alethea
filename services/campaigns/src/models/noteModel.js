import { pool } from '../db.js';

const N = 'id, owner_id AS "ownerId", campaign_id AS "campaignId", title, body, created_at AS "createdAt", updated_at AS "updatedAt"';

export const noteModel = {
  async list(ownerId, campaignId) {
    const { rows } = await pool.query(
      `SELECT ${N} FROM notes WHERE owner_id = $1 AND ($2::uuid IS NULL OR campaign_id = $2) ORDER BY updated_at DESC`,
      [ownerId, campaignId ?? null],
    );
    return rows;
  },
  async findById(id) {
    const { rows } = await pool.query(`SELECT ${N} FROM notes WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },
  async create(ownerId, { title, body, campaignId }) {
    const { rows } = await pool.query(
      `INSERT INTO notes (owner_id, title, body, campaign_id) VALUES ($1,$2,$3,$4) RETURNING ${N}`,
      [ownerId, title, body ?? '', campaignId ?? null],
    );
    return rows[0];
  },
  async update(id, { title, body }) {
    const { rows } = await pool.query(
      `UPDATE notes SET title = COALESCE($2,title), body = COALESCE($3,body), updated_at = now() WHERE id = $1 RETURNING ${N}`,
      [id, title ?? null, body ?? null],
    );
    return rows[0] ?? null;
  },
  async remove(id) {
    return (await pool.query('DELETE FROM notes WHERE id = $1', [id])).rowCount > 0;
  },
};
