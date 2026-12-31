import { pool } from '../db.js';

const PUBLIC = 'id, username, email, display_name AS "displayName", preferences, created_at AS "createdAt"';

/** Camada de modelo: só acesso à base de dados, sem regras de negócio. */
export const userModel = {
  async create({ username, email, passwordHash }) {
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING ${PUBLIC}`,
      [username, email, passwordHash],
    );
    return rows[0];
  },
  async findByEmailWithHash(email) {
    const { rows } = await pool.query(`SELECT ${PUBLIC}, password_hash AS "passwordHash" FROM users WHERE email = $1`, [email]);
    return rows[0] ?? null;
  },
  /** Só o resumo da palavra-passe, para a confirmar antes de uma ação sensível. */
  async passwordHash(id) {
    return (await pool.query('SELECT password_hash AS h FROM users WHERE id = $1', [id])).rows[0]?.h ?? null;
  },
  /** Só muda se a atual ainda for a que foi confirmada (dois pedidos ao mesmo tempo). */
  async changePassword(id, hashAtual, hashNovo) {
    const { rowCount } = await pool.query('UPDATE users SET password_hash = $3, updated_at = now() WHERE id = $1 AND password_hash = $2', [id, hashAtual, hashNovo]);
    return rowCount > 0;
  },
  async findById(id) {
    const { rows } = await pool.query(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },
  async findByUsername(username) {
    const { rows } = await pool.query(`SELECT ${PUBLIC} FROM users WHERE username = $1`, [username]);
    return rows[0] ?? null;
  },
  async existsByEmailOrUsername(email, username) {
    const { rows } = await pool.query('SELECT email, username FROM users WHERE email = $1 OR username = $2', [email, username]);
    return rows;
  },
  async update(id, { displayName, preferences }) {
    const { rows } = await pool.query(
      `UPDATE users SET display_name = COALESCE($2, display_name),
                        preferences  = COALESCE(preferences || $3::jsonb, preferences),
                        updated_at   = now()
       WHERE id = $1 RETURNING ${PUBLIC}`,
      [id, displayName ?? null, preferences ? JSON.stringify(preferences) : null],
    );
    return rows[0] ?? null;
  },
  async remove(id) {
    const { rowCount } = await pool.query('DELETE FROM users WHERE id = $1', [id]);
    return rowCount > 0;
  },
};
