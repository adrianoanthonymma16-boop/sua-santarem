import {
  canFetchUpstream,
  readPostgresCache,
  readRedisCache,
  writeCache,
  writeRedisCache,
} from './cache.ts';

export const SOURCES = {
  transparencia: 'https://transparencia.santarem.pa.gov.br/api/v1',
  movimentos: 'https://movimentos.santarem.pa.gov.br/api/v1',
  pessoal: 'https://pessoal.santarem.pa.gov.br/api/v1',
} as const;

export type Source = keyof typeof SOURCES;

export type ApiResult = {
  status: number;
  headers: Record<string, string>;
  body: string;
};

const SEGMENT_PATTERN = /^[A-Za-z0-9._~-]+$/;
const DEFAULT_TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS ?? 3600);
const UPSTREAM_TIMEOUT_MS = 8_000;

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

function normalizeQuery(searchParams: URLSearchParams): string {
  const params = new URLSearchParams(searchParams);
  params.sort();
  const query = params.toString();
  return query ? `?${query}` : '';
}

function parsePath(path: string[]): string[] | null {
  if (path.length === 0) return null;
  const decoded = path.map((segment) => decodeURIComponent(segment));
  if (
    decoded.some(
      (segment) =>
        segment === '.' ||
        segment === '..' ||
        !SEGMENT_PATTERN.test(segment),
    )
  ) {
    return null;
  }
  return decoded;
}

function isSource(value: string): value is Source {
  return Object.prototype.hasOwnProperty.call(SOURCES, value);
}

function buildUpstreamUrl(
  source: Source,
  segments: string[],
  query: string,
): string {
  return `${SOURCES[source]}/${segments.map(encodeURIComponent).join('/')}${query}`;
}

async function fetchUpstream(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'SuaSantarem/1.0',
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`upstream returned HTTP ${response.status}`);
  }
  return (await response.json()) as unknown;
}

/**
 * Fetch an allowlisted Santarém API path and persist it in Postgres + Redis.
 * Used by the scheduled sync workflow.
 */
export async function refreshSantaremPath(
  source: Source,
  rawPath: string[],
  searchParams = new URLSearchParams(),
): Promise<unknown> {
  const segments = parsePath(rawPath);
  if (!segments) {
    throw new Error('invalid path');
  }
  const query = normalizeQuery(searchParams);
  const cacheKey = `${source}:${segments.join('/')}${query}`;
  const payload = await fetchUpstream(buildUpstreamUrl(source, segments, query));
  await writeCache(cacheKey, source, segments.join('/'), payload, DEFAULT_TTL_SECONDS);
  return payload;
}

export async function handleSantaremRequest(url: URL): Promise<ApiResult> {
  const prefix = '/api/santarem/';
  if (!url.pathname.startsWith(prefix)) {
    return jsonResult(404, { error: 'not_found' });
  }

  const parts = url.pathname.slice(prefix.length).split('/').filter(Boolean);
  const source = parts.shift();
  if (!source || !isSource(source)) {
    return jsonResult(400, { error: 'unknown_source' });
  }
  const segments = parsePath(parts);
  if (!segments) {
    return jsonResult(400, { error: 'invalid_path' });
  }

  const query = normalizeQuery(url.searchParams);
  const cacheKey = `${source}:${segments.join('/')}${query}`;

  const redisPayload = await readRedisCache(cacheKey);
  if (redisPayload !== null) {
    return jsonResult(200, redisPayload, {
      'x-cache': 'HIT',
      'x-cache-source': 'redis',
    });
  }

  const cached = await readPostgresCache(cacheKey);
  if (cached?.fresh) {
    const ttlSeconds = Math.max(
      1,
      Math.ceil((cached.expiresAt.getTime() - Date.now()) / 1000),
    );
    await writeRedisCache(cacheKey, cached.payload, ttlSeconds);
    return jsonResult(200, cached.payload, {
      'x-cache': 'HIT',
      'x-cache-source': 'postgres',
    });
  }

  if (!(await canFetchUpstream())) {
    if (cached) {
      return jsonResult(200, cached.payload, {
        'x-cache': 'STALE',
        'x-cache-source': 'postgres',
        'x-cache-warning': 'upstream-rate-limit',
      });
    }
    return jsonResult(429, { error: 'upstream_rate_limit' });
  }

  try {
    const payload = await fetchUpstream(
      buildUpstreamUrl(source, segments, query),
    );
    await writeCache(
      cacheKey,
      source,
      segments.join('/'),
      payload,
      DEFAULT_TTL_SECONDS,
    );
    return jsonResult(200, payload, { 'x-cache': 'MISS' });
  } catch (error) {
    console.error(
      '[santarem] upstream fetch failed:',
      error instanceof Error ? error.message : error,
    );
    if (cached) {
      return jsonResult(200, cached.payload, {
        'x-cache': 'STALE',
        'x-cache-source': 'postgres',
        'x-cache-warning': 'upstream-unavailable',
      });
    }
    return jsonResult(502, { error: 'upstream_unavailable' });
  }
}
