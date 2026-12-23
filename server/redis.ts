import { Redis } from 'ioredis';

let client: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (client !== undefined) return client;

  const url = process.env.REDIS_URL;
  if (!url) {
    client = null;
    return null;
  }

  const redis = new Redis(url, {
    connectTimeout: 2_000,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (times) => Math.min(times * 500, 5_000),
  });
  redis.on('error', (error) => {
    console.warn('[redis] unavailable:', error.message);
  });
  client = redis;
  return client;
}

/**
 * Return a Redis client that is ready to accept commands, waiting briefly on
 * cold starts so the first command is not dropped while the socket connects.
 */
export async function getReadyRedis(): Promise<Redis | null> {
  const redis = getRedis();
  if (!redis) return null;
  if (redis.status === 'ready') return redis;
  if (redis.status !== 'wait' && redis.status !== 'connecting' && redis.status !== 'connect') {
    return null;
  }

  await new Promise<void>((resolve) => {
    const timer = setTimeout(done, 1_500);
    function done() {
      clearTimeout(timer);
      redis.off('ready', done);
      redis.off('error', done);
      redis.off('end', done);
      resolve();
    }
    redis.once('ready', done);
    redis.once('error', done);
    redis.once('end', done);
  });

  return redis.status === 'ready' ? redis : null;
}

export async function closeRedis(): Promise<void> {
  if (client) {
    client.disconnect();
    client = undefined;
  }
}
