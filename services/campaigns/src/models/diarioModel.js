import { pool } from '../db.js';

const D = 'id, campaign_id AS "campaignId", tipo, nome, descricao, visivel, created_at AS "createdAt", updated_at AS "updatedAt"';

/** Personagens do mestre (NPCs) e locais da campanha. */
export const diarioModel = {
  /** soVisiveis: o que os jogadores já podem saber. */
  async list(campaignId, soVisiveis) {
    const { rows } = await pool.query(
      `SELECT ${D} FROM diario WHERE campaign_id = $1 AND (visivel OR NOT $2::boolean) ORDER BY lower(nome), id`,
      [campaignId, soVisiveis],
    );
    return rows;
  },
  async create(campaignId, { tipo, nome, descricao, visivel }) {
    const { rows } = await pool.query(
      `INSERT INTO diario (campaign_id, tipo, nome, descricao, visivel) VALUES ($1,$2,$3,$4,$5) RETURNING ${D}`,
      [campaignId, tipo, nome, descricao ?? '', visivel ?? true],
    );
    return rows[0];
  },
  /** Só mexe no registo se for desta campanha. */
  async update(campaignId, id, { nome, descricao, visivel }) {
    const { rows } = await pool.query(
      `UPDATE diario SET nome = COALESCE($3,nome), descricao = COALESCE($4,descricao), visivel = COALESCE($5,visivel), updated_at = now()
       WHERE campaign_id = $1 AND id = $2 RETURNING ${D}`,
      [campaignId, id, nome ?? null, descricao ?? null, visivel ?? null],
    );
    return rows[0] ?? null;
  },
  async remove(campaignId, id) {
    return (await pool.query('DELETE FROM diario WHERE campaign_id = $1 AND id = $2', [campaignId, id])).rowCount > 0;
  },
};
