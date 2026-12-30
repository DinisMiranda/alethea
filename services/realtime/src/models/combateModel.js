import { pool } from '../db.js';

const C = 'id, campaign_id AS "campaignId", mestre_id AS "mestreId", estado, ronda, turno, versao, created_at AS "createdAt", updated_at AS "updatedAt", terminado_em AS "terminadoEm"';
const P = 'id, character_id AS "characterId", owner_id AS "ownerId", recurso, nome, iniciativa, pv_atual AS "pvAtual", pv_maximo AS "pvMaximo", condicoes, visivel';

async function comCombatentes(db, combate) {
  if (!combate) return null;
  const { rows } = await db.query(`SELECT ${P} FROM combatentes WHERE combate_id = $1 ORDER BY ordem`, [combate.id]);
  return { ...combate, combatentes: rows };
}

/** Um combate é lido e gravado inteiro: `combatentes` vem sempre pela ordem dos turnos. */
export const combateModel = {
  /** Devolve null se a campanha já tiver um combate por terminar. */
  async criar(campaignId, mestreId) {
    const { rows } = await pool.query(
      `INSERT INTO combates (campaign_id, mestre_id) VALUES ($1,$2)
       ON CONFLICT (campaign_id) WHERE estado <> 'terminado' DO NOTHING RETURNING ${C}`,
      [campaignId, mestreId],
    );
    return rows[0] ? { ...rows[0], combatentes: [] } : null;
  },
  async porId(id) {
    return comCombatentes(pool, (await pool.query(`SELECT ${C} FROM combates WHERE id = $1`, [id])).rows[0]);
  },
  async abertoDaCampanha(campaignId) {
    const { rows } = await pool.query(`SELECT ${C} FROM combates WHERE campaign_id = $1 AND estado <> 'terminado'`, [campaignId]);
    return comCombatentes(pool, rows[0]);
  },

  /**
   * Lê o combate com a linha bloqueada, deixa `mudar` alterá-lo e grava tudo com a versão seguinte.
   * Duas escritas ao mesmo tempo, mesmo em réplicas diferentes, correm uma a seguir à outra.
   * Se `mudar` falhar, nada fica gravado.
   */
  async alterar(id, mudar) {
    const db = await pool.connect();
    let falha;
    try {
      await db.query('BEGIN');
      const lido = await comCombatentes(db, (await db.query(`SELECT ${C} FROM combates WHERE id = $1 FOR UPDATE`, [id])).rows[0]);
      if (!lido) { await db.query('ROLLBACK'); return null; }
      await mudar(lido);
      const { rows } = await db.query(
        `UPDATE combates SET estado = $2::varchar, ronda = $3, turno = $4, versao = versao + 1, updated_at = now(),
           terminado_em = CASE WHEN $2::varchar = 'terminado' THEN COALESCE(terminado_em, now()) END
         WHERE id = $1 RETURNING ${C}`,
        [id, lido.estado, lido.ronda, lido.turno],
      );
      await db.query('DELETE FROM combatentes WHERE combate_id = $1 AND id <> ALL($2::uuid[])', [id, lido.combatentes.map((p) => p.id)]);
      await db.query(
        `INSERT INTO combatentes (id, combate_id, character_id, owner_id, recurso, nome, iniciativa, ordem, pv_atual, pv_maximo, condicoes, visivel)
         SELECT id, $1, "characterId", "ownerId", recurso, nome, iniciativa, ordem, "pvAtual", "pvMaximo", condicoes, visivel
         FROM jsonb_to_recordset($2::jsonb) AS p(id uuid, "characterId" text, "ownerId" uuid, recurso text, nome text, iniciativa int,
           ordem int, "pvAtual" int, "pvMaximo" int, condicoes jsonb, visivel boolean)
         ON CONFLICT (id) DO UPDATE SET iniciativa = EXCLUDED.iniciativa, ordem = EXCLUDED.ordem, pv_atual = EXCLUDED.pv_atual,
           pv_maximo = EXCLUDED.pv_maximo, condicoes = EXCLUDED.condicoes, visivel = EXCLUDED.visivel`,
        [id, JSON.stringify(lido.combatentes.map((p, ordem) => ({ ...p, ordem })))],
      );
      await db.query('COMMIT');
      return { ...rows[0], combatentes: lido.combatentes };
    } catch (err) {
      await db.query('ROLLBACK').catch((e) => { falha = e; });
      throw err;
    } finally {
      db.release(falha); // com erro, o pool deita fora a ligação em vez de a reutilizar
    }
  },

  /** Combates onde alguém tem fichas (em todas as campanhas, ou só numa). */
  async comFichasDe(userId, campaignId) {
    const { rows } = await pool.query(
      `SELECT DISTINCT c.id FROM combates c JOIN combatentes p ON p.combate_id = c.id
       WHERE p.owner_id = $1 AND ($2::uuid IS NULL OR c.campaign_id = $2)`,
      [userId, campaignId ?? null],
    );
    return rows.map((r) => r.id);
  },
  removerDaCampanha: (campaignId) => pool.query('DELETE FROM combates WHERE campaign_id = $1', [campaignId]),
  /** Devolve as campanhas afetadas. */
  async removerDoMestre(userId) {
    const { rows } = await pool.query('DELETE FROM combates WHERE mestre_id = $1 RETURNING campaign_id', [userId]);
    return [...new Set(rows.map((r) => r.campaign_id))];
  },
};
