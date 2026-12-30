import { pool } from '../db.js';

const C = `c.id, c.name, c.system, c.description, c.cover_url AS "coverUrl", c.owner_id AS "ownerId",
           c.join_code AS "joinCode", c.status, c.house_rules AS "houseRules", c.sessao_zero AS "sessaoZero", c.created_at AS "createdAt",
           (c.personalizacao <> '{}'::jsonb) AS "personalizada", c.personalizada_em AS "personalizadaEm"`;

export const campaignModel = {
  async listForUser(userId, role) {
    const { rows } = await pool.query(
      `SELECT ${C}, m.role, (SELECT count(*)::int FROM sessions s WHERE s.campaign_id = c.id) AS "sessionCount"
       FROM campaigns c JOIN campaign_members m ON m.campaign_id = c.id
       WHERE m.user_id = $1 AND ($2::text IS NULL OR m.role = $2) ORDER BY c.updated_at DESC`,
      [userId, role ?? null],
    );
    return rows;
  },
  async findById(id) {
    const { rows } = await pool.query(`SELECT ${C} FROM campaigns c WHERE c.id = $1`, [id]);
    return rows[0] ?? null;
  },
  async findByJoinCode(code) {
    const { rows } = await pool.query(`SELECT ${C} FROM campaigns c WHERE c.join_code = $1`, [code]);
    return rows[0] ?? null;
  },
  async create({ name, system, description, coverUrl, houseRules, ownerId, ownerUsername, joinCode }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `INSERT INTO campaigns (name, system, description, cover_url, house_rules, owner_id, join_code)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [name, system, description ?? null, coverUrl ?? null, JSON.stringify(houseRules ?? []), ownerId, joinCode],
      );
      await client.query(`INSERT INTO campaign_members (campaign_id, user_id, role, username) VALUES ($1,$2,'mestre',$3)`, [rows[0].id, ownerId, ownerUsername ?? null]);
      await client.query('COMMIT');
      return this.findById(rows[0].id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
  /** Devolve null se o sistema mudava numa campanha com personalização (a guarda do 409, aqui sem corridas). */
  async update(id, { name, system, description, coverUrl, status, houseRules, sessaoZero }) {
    const { rowCount } = await pool.query(
      `UPDATE campaigns SET name = COALESCE($2,name), system = COALESCE($3,system), description = COALESCE($4,description),
       cover_url = CASE WHEN $9 THEN $5 ELSE cover_url END, status = COALESCE($6,status), house_rules = COALESCE($7::jsonb,house_rules),
       sessao_zero = COALESCE($8::jsonb,sessao_zero), updated_at = now()
       WHERE id = $1 AND ($3::text IS NULL OR personalizacao = '{}'::jsonb OR lower(btrim(system)) = lower(btrim($3)))`,
      [id, name ?? null, system ?? null, description ?? null, coverUrl ?? null, status ?? null, houseRules ? JSON.stringify(houseRules) : null,
       sessaoZero ? JSON.stringify(sessaoZero) : null, coverUrl !== undefined],
    );
    return rowCount ? this.findById(id) : null;
  },
  /** A personalização do sistema (só por este caminho: a lista e o detalhe trazem apenas `personalizada`). */
  async getPersonalizacao(id) {
    const { rows } = await pool.query('SELECT personalizacao, personalizada_em AS "atualizadaEm" FROM campaigns WHERE id = $1', [id]);
    const r = rows[0];
    return r ? { personalizacao: Object.keys(r.personalizacao).length ? r.personalizacao : null, atualizadaEm: r.atualizadaEm } : null;
  },
  async setPersonalizacao(id, personalizacao) {
    await pool.query('UPDATE campaigns SET personalizacao = $2::jsonb, personalizada_em = now(), updated_at = now() WHERE id = $1', [id, JSON.stringify(personalizacao)]);
    return this.getPersonalizacao(id);
  },
  async clearPersonalizacao(id) {
    await pool.query(`UPDATE campaigns SET personalizacao = '{}', personalizada_em = NULL, updated_at = now() WHERE id = $1`, [id]);
  },
  async remove(id) {
    return (await pool.query('DELETE FROM campaigns WHERE id = $1', [id])).rowCount > 0;
  },
  async getRole(campaignId, userId) {
    const { rows } = await pool.query('SELECT role FROM campaign_members WHERE campaign_id = $1 AND user_id = $2', [campaignId, userId]);
    return rows[0]?.role ?? null;
  },
  async listMembers(campaignId) {
    const { rows } = await pool.query(
      'SELECT user_id AS "userId", username, role, joined_at AS "joinedAt" FROM campaign_members WHERE campaign_id = $1 ORDER BY joined_at',
      [campaignId],
    );
    return rows;
  },
  async addMember(campaignId, userId, role = 'jogador', username = null) {
    await pool.query(
      'INSERT INTO campaign_members (campaign_id, user_id, role, username) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [campaignId, userId, role, username],
    );
  },
  async removeMember(campaignId, userId) {
    return (await pool.query('DELETE FROM campaign_members WHERE campaign_id = $1 AND user_id = $2', [campaignId, userId])).rowCount > 0;
  },
  /** Devolve os ids das campanhas que eram dele e desapareceram. */
  async removeUserEverywhere(userId) {
    const { rows } = await pool.query('DELETE FROM campaigns WHERE owner_id = $1 RETURNING id', [userId]);
    await pool.query('DELETE FROM campaign_members WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM notes WHERE owner_id = $1', [userId]);
    return rows.map((r) => r.id);
  },
};
