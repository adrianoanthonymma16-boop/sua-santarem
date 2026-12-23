import { attachDatabasePool } from '@vercel/functions';
import { parseEnv } from '@neon/env';
import { Pool } from 'pg';

import config from '../neon.ts';

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    const neonEnv = parseEnv(config, ['DATABASE_URL']);
    pool = new Pool({
      connectionString: neonEnv.postgres.databaseUrl,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
    if (process.env.VERCEL) {
      attachDatabasePool(pool);
    }
  }
  return pool;
}

export async function checkDatabaseHealth(): Promise<void> {
  await getPool().query('SELECT 1');
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
