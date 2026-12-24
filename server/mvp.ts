import { readPostgresCache, readRedisCache } from './cache.js';

export type ApiResult = {
  status: number;
  headers: Record<string, string>;
  body: string;
};

const SNAPSHOT_KEYS: Record<string, string> = {
  vereadores: 'mvp:vereadores',
  gastos: 'mvp:gastos',
  licitacoes: 'mvp:licitacoes',
  'gastos-anuais': 'mvp:gastos-anuais',
  prefeito: 'mvp:prefeito',
  leis: 'mvp:leis',
  projetos: 'mvp:projetos',
};

function jsonResult(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): ApiResult {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
    body: JSON.stringify(body),
  };
}

async function readSnapshot(cacheKey: string): Promise<{
  payload: unknown;
  source: 'redis' | 'postgres';
} | null> {
  const redisPayload = await readRedisCache(cacheKey);
  if (redisPayload !== null) {
    return { payload: redisPayload, source: 'redis' };
  }
  const cached = await readPostgresCache(cacheKey);
  if (cached) {
    return { payload: cached.payload, source: 'postgres' };
  }
  return null;
}

export async function handleMvpRequest(url: URL): Promise<ApiResult> {
  const prefix = '/api/mvp/';
  if (!url.pathname.startsWith(prefix)) {
    return jsonResult(404, { error: 'not_found' });
  }

  const name = url.pathname.slice(prefix.length).replace(/\/+$/, '');
  const cacheKey = SNAPSHOT_KEYS[name];
  if (!cacheKey) {
    return jsonResult(404, { error: 'not_found' });
  }

  const snapshot = await readSnapshot(cacheKey);
  if (!snapshot) {
    return jsonResult(503, {
      error: 'snapshot_not_ready',
      message: 'Execute a sincronização (npm run sync) para popular os dados.',
    });
  }

  return jsonResult(200, snapshot.payload, {
    'x-cache': 'HIT',
    'x-cache-source': snapshot.source,
  });
}
