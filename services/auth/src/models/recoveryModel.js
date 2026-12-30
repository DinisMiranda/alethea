import { pool } from '../db.js';

/** Pedidos de recuperação da palavra-passe: no máximo um por utilizador, só com o hash do código. */
export const recoveryModel = {
  /** Guarda o pedido e substitui o anterior. Devolve false se não houver conta ou se o último tiver menos de 1 minuto. */
  async guardar(email, codeHash) {
    const { rowCount } = await pool.query(
      `INSERT INTO password_resets (user_id, code_hash, expires_at)
       SELECT id, $2, now() + interval '15 minutes' FROM users WHERE email = $1
       ON CONFLICT (user_id) DO UPDATE
         SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0, created_at = now()
         WHERE password_resets.created_at < now() - interval '1 minute'`,
      [email, codeHash],
    );
    return rowCount > 0;
  },
  /** Apaga um pedido cujo email não chegou a sair, para a pessoa poder pedir outro sem esperar. */
  async anular(email, codeHash) {
    await pool.query('DELETE FROM password_resets r USING users u WHERE u.id = r.user_id AND u.email = $1 AND r.code_hash = $2', [email, codeHash]);
  },
  /** Conta uma tentativa e devolve o pedido ainda válido. O UPDATE é atómico: pedidos em paralelo não passam das 5. */
  async tentar(email) {
    const { rows } = await pool.query(
      `UPDATE password_resets r SET attempts = r.attempts + 1
       FROM users u
       WHERE u.id = r.user_id AND u.email = $1 AND r.expires_at > now() AND r.attempts < 5
       RETURNING r.user_id AS "userId", r.code_hash AS "codeHash"`,
      [email],
    );
    return rows[0] ?? null;
  },
  /** Gasta o código e muda a palavra-passe na mesma instrução: o código só serve uma vez. */
  async concluir(userId, codeHash, passwordHash) {
    const { rowCount } = await pool.query(
      `WITH usado AS (
         DELETE FROM password_resets WHERE user_id = $1 AND code_hash = $2 AND expires_at > now() RETURNING user_id
       )
       UPDATE users SET password_hash = $3, updated_at = now() FROM usado WHERE users.id = usado.user_id`,
      [userId, codeHash, passwordHash],
    );
    return rowCount > 0;
  },
};
