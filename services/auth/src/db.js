import pg from 'pg';
import { config } from './config.js';
import { logger } from './lib/logger.js';

// keepAlive e query_timeout: numa troca de primário, uma ligação a um socket morto falha em
// segundos em vez de ficar presa (e esgotar o pool).
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 5000,
  query_timeout: 10000,
});
// Numa troca de primário (Patroni), as ligações paradas no pool caem. Sem este handler o
// processo terminava; assim o pool descarta-as e o pedido seguinte abre uma ligação nova.
pool.on('error', (err) => logger.warn({ err: err.message }, 'ligação à base de dados perdida'));

/** Cria as tabelas se não existirem (migração inicial simples). */
export async function migrate() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE TABLE IF NOT EXISTS users (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username      VARCHAR(32)  NOT NULL UNIQUE,
      email         VARCHAR(254) NOT NULL UNIQUE,
      password_hash TEXT         NOT NULL,
      display_name  VARCHAR(64),
      preferences   JSONB        NOT NULL DEFAULT '{"idioma":"pt-PT","tema":"escuro"}',
      created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
      updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS password_resets (
      user_id    UUID        PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash  CHAR(64)    NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts   INT         NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    -- Sem "sistemas" por omissão: é assim que a app sabe que a conta ainda não escolheu (primeiro acesso).
    ALTER TABLE users ALTER COLUMN preferences SET DEFAULT '{"idioma":"pt-PT","tema":"escuro"}';
  `);
  logger.info('migração concluída');
}
