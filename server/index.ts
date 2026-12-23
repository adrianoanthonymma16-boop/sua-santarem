import { createServer, type ServerResponse } from 'node:http';

import { checkDatabaseHealth, closePool } from './db.ts';
import { handleMvpRequest } from './mvp.ts';
import { closeRedis } from './redis.ts';
import { handleSantaremRequest } from './santarem.ts';

const PORT = Number(process.env.API_PORT ?? 3001);
const HOST = process.env.API_HOST ?? '127.0.0.1';

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    try {
      await checkDatabaseHealth();
      sendJson(res, 200, { status: 'ok', database: 'connected' });
    } catch (error) {
      console.error(
        '[api] database health check failed:',
        error instanceof Error ? error.message : error,
      );
      sendJson(res, 503, { status: 'error', database: 'unavailable' });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/santarem/')) {
    const result = await handleSantaremRequest(url);
    res.writeHead(result.status, result.headers);
    res.end(result.body);
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/mvp/')) {
    const result = await handleMvpRequest(url);
    res.writeHead(result.status, result.headers);
    res.end(result.body);
    return;
  }

  sendJson(res, 404, { error: 'not_found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[api] listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => {
    void Promise.allSettled([closePool(), closeRedis()]).finally(() =>
      process.exit(0),
    );
  });
  server.closeAllConnections();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
