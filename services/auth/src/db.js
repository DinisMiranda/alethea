import pg from 'pg';
import { config } from './config.js';
import { logger } from './lib/logger.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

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
      preferences   JSONB        NOT NULL DEFAULT '{"idioma":"pt-PT","tema":"escuro","sistemas":[]}',
      created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
      updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
    );
  `);
  logger.info('migração concluída');
}
