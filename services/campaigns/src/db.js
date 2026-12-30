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

export async function migrate() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE TABLE IF NOT EXISTS campaigns (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        VARCHAR(80)  NOT NULL,
      system      VARCHAR(40)  NOT NULL,
      description TEXT,
      cover_url   TEXT,
      owner_id    UUID         NOT NULL,
      join_code   CHAR(6)      NOT NULL UNIQUE,
      status      VARCHAR(12)  NOT NULL DEFAULT 'ativa',
      created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS campaign_members (
      campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      user_id     UUID NOT NULL,
      role        VARCHAR(8) NOT NULL CHECK (role IN ('mestre', 'jogador')),
      joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (campaign_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      title        VARCHAR(80) NOT NULL,
      scheduled_at TIMESTAMPTZ NOT NULL,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS attendance (
      session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      user_id    UUID NOT NULL,
      status     VARCHAR(10) NOT NULL CHECK (status IN ('presente', 'ausente')),
      PRIMARY KEY (session_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS notes (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id    UUID NOT NULL,
      campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
      title       VARCHAR(120) NOT NULL,
      body        TEXT NOT NULL DEFAULT '',
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS house_rules JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sessao_zero JSONB NOT NULL DEFAULT '{}';
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS personalizacao JSONB NOT NULL DEFAULT '{}';
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS personalizada_em TIMESTAMPTZ;
    ALTER TABLE campaign_members ADD COLUMN IF NOT EXISTS username VARCHAR(32);
    CREATE INDEX IF NOT EXISTS idx_members_user ON campaign_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_notes_owner ON notes(owner_id);
    ALTER TABLE notes ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES sessions(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_notes_session ON notes(session_id);
    ALTER TABLE sessions ADD COLUMN IF NOT EXISTS resumo TEXT NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS diario (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      tipo        VARCHAR(8) NOT NULL CHECK (tipo IN ('npc', 'local')),
      nome        VARCHAR(80) NOT NULL,
      descricao   TEXT NOT NULL DEFAULT '',
      visivel     BOOLEAN NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_diario_campaign ON diario(campaign_id);
  `);
  logger.info('migração concluída');
}
