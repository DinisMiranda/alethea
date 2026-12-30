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
    CREATE TABLE IF NOT EXISTS combates (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      campaign_id  UUID        NOT NULL,
      mestre_id    UUID        NOT NULL,
      estado       VARCHAR(10) NOT NULL DEFAULT 'preparar' CHECK (estado IN ('preparar', 'ativo', 'terminado')),
      ronda        INTEGER     NOT NULL DEFAULT 0,
      turno        UUID,
      versao       INTEGER     NOT NULL DEFAULT 1,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      terminado_em TIMESTAMPTZ
    );
    -- Só um combate por terminar em cada campanha, mesmo com dois pedidos ao mesmo tempo.
    CREATE UNIQUE INDEX IF NOT EXISTS uq_combate_aberto ON combates(campaign_id) WHERE estado <> 'terminado';
    CREATE INDEX IF NOT EXISTS idx_combates_campanha ON combates(campaign_id);
    CREATE TABLE IF NOT EXISTS combatentes (
      id           UUID PRIMARY KEY,
      combate_id   UUID         NOT NULL REFERENCES combates(id) ON DELETE CASCADE,
      character_id VARCHAR(24),
      owner_id     UUID,
      recurso      VARCHAR(14),
      nome         VARCHAR(60)  NOT NULL,
      iniciativa   INTEGER,
      ordem        INTEGER      NOT NULL,
      pv_atual     INTEGER,
      pv_maximo    INTEGER,
      condicoes    JSONB        NOT NULL DEFAULT '[]',
      visivel      BOOLEAN      NOT NULL DEFAULT true,
      UNIQUE (combate_id, character_id)
    );
    CREATE INDEX IF NOT EXISTS idx_combatentes_dono ON combatentes(owner_id);
    -- Uma TV à espera tem código; depois de aprovada tem campanha.
    CREATE TABLE IF NOT EXISTS tvs (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      codigo      CHAR(4)     UNIQUE,
      token_hash  CHAR(64)    NOT NULL UNIQUE,
      campaign_id UUID,
      mestre_id   UUID,
      mesa        JSONB,
      opcoes      JSONB,
      expira_em   TIMESTAMPTZ NOT NULL,
      ligada_em   TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_tvs_campanha ON tvs(campaign_id);
  `);
  logger.info('migração concluída');
}
