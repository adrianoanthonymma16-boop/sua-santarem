import { closePool, getPool } from '../server/db.ts';

await getPool().query(`
  CREATE TABLE IF NOT EXISTS api_cache (
    cache_key TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    path TEXT NOT NULL,
    payload JSONB NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
  );

  CREATE INDEX IF NOT EXISTS api_cache_source_path_idx
    ON api_cache (source, path);
`);

console.log('[db] api_cache table ready');
await closePool();
