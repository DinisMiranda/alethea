import { pool } from '../db.js';

const T = 'id, campaign_id AS "campaignId", mesa, opcoes, expira_em AS "expiraEm", ligada_em AS "ligadaEm"';

/** TVs da mesa. Do token guarda-se só o resumo (SHA-256): quem ler a base de dados não consegue usá-lo. */
export const tvModel = {
  /** Fica à espera de aprovação. Devolve null se o código estiver em uso, ou se já houver demasiadas à espera. */
  async criar({ codigo, tokenHash, expiraEm, maximoAEspera }) {
    await pool.query('DELETE FROM tvs WHERE expira_em < now()');
    const { rows } = await pool.query(
      `INSERT INTO tvs (codigo, token_hash, expira_em)
       SELECT $1, $2, $3 WHERE (SELECT count(*) FROM tvs WHERE codigo IS NOT NULL) < $4
       ON CONFLICT DO NOTHING RETURNING ${T}`,
      [codigo, tokenHash, expiraEm, maximoAEspera],
    );
    return rows[0] ?? null;
  },
  async porToken(tokenHash) {
    return (await pool.query(`SELECT ${T} FROM tvs WHERE token_hash = $1 AND expira_em > now()`, [tokenHash])).rows[0] ?? null;
  },
  /** O código serve uma só vez: ao ligar, desaparece. */
  async ligar(codigo, { campaignId, mestreId, mesa, opcoes, expiraEm }) {
    const { rows } = await pool.query(
      `UPDATE tvs SET codigo = NULL, campaign_id = $2, mestre_id = $3, mesa = $4, opcoes = $5, expira_em = $6, ligada_em = now()
       WHERE codigo = $1 AND expira_em > now() RETURNING ${T}`,
      [codigo, campaignId, mestreId, JSON.stringify(mesa), JSON.stringify(opcoes), expiraEm],
    );
    return rows[0] ?? null;
  },
  async porId(id) {
    return (await pool.query(`SELECT ${T} FROM tvs WHERE id = $1 AND campaign_id IS NOT NULL AND expira_em > now()`, [id])).rows[0] ?? null;
  },
  async daCampanha(campaignId) {
    return (await pool.query(`SELECT ${T} FROM tvs WHERE campaign_id = $1 AND expira_em > now() ORDER BY ligada_em`, [campaignId])).rows;
  },
  async mudarOpcoes(id, opcoes) {
    return (await pool.query(`UPDATE tvs SET opcoes = $2 WHERE id = $1 RETURNING ${T}`, [id, JSON.stringify(opcoes)])).rows[0] ?? null;
  },
  remover: (id) => pool.query('DELETE FROM tvs WHERE id = $1', [id]),
  removerDaCampanha: (campaignId) => pool.query('DELETE FROM tvs WHERE campaign_id = $1', [campaignId]),
  /** Devolve os ids das que saíram, para lhes fechar a ligação. */
  async removerDoMestre(mestreId) {
    return (await pool.query('DELETE FROM tvs WHERE mestre_id = $1 RETURNING id', [mestreId])).rows.map((r) => r.id);
  },
};
