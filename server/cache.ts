import { getPool } from './db.ts';
import { getReadyRedis } from './redis.ts';

const DEFAULT_TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS ?? 3600);
const UPSTREAM_RATE_LIMIT_PER_MINUTE = Number(
  process.env.UPSTREAM_RATE_LIMIT_PER_MINUTE ?? 50,
);

export type PostgresCacheEntry = {
  payload: unknown;
  fetchedAt: Date;
  expiresAt: Date;
  fresh: boolean;
};

export async function readRedisCache(cacheKey: string): Promise<unknown | null> {
  const redis = await getReadyRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(cacheKey);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch (error) {
    console.warn(
      '[cache] redis read failed:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

export async function writeRedisCache(
  cacheKey: string,
  payload: unknown,
  ttlSeconds: number,
): Promise<void> {
  const redis = await getReadyRedis();
  if (!redis) return;
  try {
    await redis.set(cacheKey, JSON.stringify(payload), 'EX', Math.max(1, ttlSeconds));
  } catch (error) {
    console.warn(
      '[cache] redis write failed:',
      error instanceof Error ? error.message : error,
    );
  }
}

export async function readPostgresCache(
  cacheKey: string,
): Promise<PostgresCacheEntry | null> {
  try {
    const result = await getPool().query<{
      payload: unknown;
      fetched_at: Date;
      expires_at: Date;
      fresh: boolean;
    }>(
      `SELECT payload, fetched_at, expires_at, (expires_at > now()) AS fresh
         FROM api_cache
        WHERE cache_key = $1`,
      [cacheKey],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      payload: row.payload,
      fetchedAt: row.fetched_at,
      expiresAt: row.expires_at,
      fresh: row.fresh,
    };
  } catch (error) {
    console.warn(
      '[cache] postgres read failed:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

export async function writeCache(
  cacheKey: string,
  source: string,
  path: string,
  payload: unknown,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): Promise<void> {
  const serialized = JSON.stringify(payload);
  try {
    await getPool().query(
      `INSERT INTO api_cache (cache_key, source, path, payload, fetched_at, expires_at)
       VALUES ($1, $2, $3, $4::jsonb, now(), now() + ($5 * interval '1 second'))
       ON CONFLICT (cache_key) DO UPDATE
         SET source = EXCLUDED.source,
             path = EXCLUDED.path,
             payload = EXCLUDED.payload,
             fetched_at = EXCLUDED.fetched_at,
             expires_at = EXCLUDED.expires_at`,
      [cacheKey, source, path, serialized, ttlSeconds],
    );
  } catch (error) {
    console.warn(
      '[cache] postgres write failed:',
      error instanceof Error ? error.message : error,
    );
  }
  await writeRedisCache(cacheKey, payload, ttlSeconds);
}

export async function canFetchUpstream(): Promise<boolean> {
  const redis = await getReadyRedis();
  if (!redis) return true;
  try {
    const bucket = Math.floor(Date.now() / 60_000);
    const key = `santarem:upstream:minute:${bucket}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, 120);
    }
    return count <= UPSTREAM_RATE_LIMIT_PER_MINUTE;
  } catch (error) {
    console.warn(
      '[cache] redis rate-limit failed:',
      error instanceof Error ? error.message : error,
    );
    return true;
  }
}
