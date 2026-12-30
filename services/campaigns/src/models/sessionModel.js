import { pool } from '../db.js';

const S = 'id, campaign_id AS "campaignId", title, resumo, scheduled_at AS "scheduledAt", created_at AS "createdAt"';

export const sessionModel = {
  async list(campaignId) {
    const { rows } = await pool.query(
      `SELECT ${S},
         (SELECT COALESCE(json_agg(json_build_object('userId', a.user_id, 'status', a.status)), '[]')
            FROM attendance a WHERE a.session_id = s.id) AS attendance
       FROM sessions s WHERE campaign_id = $1 ORDER BY scheduled_at`,
      [campaignId],
    );
    return rows;
  },
  async findById(id) {
    const { rows } = await pool.query(`SELECT ${S} FROM sessions WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },
  async create(campaignId, { title, scheduledAt }) {
    const { rows } = await pool.query(`INSERT INTO sessions (campaign_id, title, scheduled_at) VALUES ($1,$2,$3) RETURNING ${S}`, [campaignId, title, scheduledAt]);
    return rows[0];
  },
  async update(id, { title, scheduledAt, resumo }) {
    const { rows } = await pool.query(
      `UPDATE sessions SET title = COALESCE($2,title), scheduled_at = COALESCE($3,scheduled_at), resumo = COALESCE($4,resumo) WHERE id = $1 RETURNING ${S}`,
      [id, title ?? null, scheduledAt ?? null, resumo ?? null],
    );
    return rows[0] ?? null;
  },
  async remove(id) {
    return (await pool.query('DELETE FROM sessions WHERE id = $1', [id])).rowCount > 0;
  },
  async setAttendance(sessionId, userId, status) {
    await pool.query(
      `INSERT INTO attendance (session_id, user_id, status) VALUES ($1,$2,$3)
       ON CONFLICT (session_id, user_id) DO UPDATE SET status = EXCLUDED.status`,
      [sessionId, userId, status],
    );
  },
};
