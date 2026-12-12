import { pool } from '../db.js';

// A sessão ligada vem com o título e o número de ordem na campanha (calculado: muda se se reagendar ou apagar uma sessão).
const N = `n.id, n.owner_id AS "ownerId", n.campaign_id AS "campaignId", n.title, n.body, n.created_at AS "createdAt", n.updated_at AS "updatedAt",
  n.session_id AS "sessionId", s.title AS "sessionTitle",
  (SELECT count(*)::int FROM sessions s2 WHERE s2.campaign_id = s.campaign_id AND s2.scheduled_at <= s.scheduled_at) AS "sessionNumber"`;
const FROM = 'notes n LEFT JOIN sessions s ON s.id = n.session_id';

export const noteModel = {
  async list(ownerId, campaignId) {
    const { rows } = await pool.query(
      `SELECT ${N} FROM ${FROM} WHERE n.owner_id = $1 AND ($2::uuid IS NULL OR n.campaign_id = $2) ORDER BY n.updated_at DESC`,
      [ownerId, campaignId ?? null],
    );
    return rows;
  },
  async findById(id) {
    const { rows } = await pool.query(`SELECT ${N} FROM ${FROM} WHERE n.id = $1`, [id]);
    return rows[0] ?? null;
  },
  async create(ownerId, { title, body, campaignId, sessionId }) {
    const { rows } = await pool.query(
      'INSERT INTO notes (owner_id, title, body, campaign_id, session_id) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [ownerId, title, body ?? '', campaignId ?? null, sessionId ?? null],
    );
    return this.findById(rows[0].id);
  },
  /** sessionId: undefined mantém, null desliga, um id liga. */
  async update(id, { title, body, sessionId }) {
    const { rowCount } = await pool.query(
      `UPDATE notes SET title = COALESCE($2,title), body = COALESCE($3,body),
         session_id = CASE WHEN $4::boolean THEN $5::uuid ELSE session_id END, updated_at = now()
       WHERE id = $1`,
      [id, title ?? null, body ?? null, sessionId !== undefined, sessionId ?? null],
    );
    return rowCount ? this.findById(id) : null;
  },
  async remove(id) {
    return (await pool.query('DELETE FROM notes WHERE id = $1', [id])).rowCount > 0;
  },
};
