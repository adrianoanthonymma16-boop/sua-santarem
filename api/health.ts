import type { IncomingMessage, ServerResponse } from 'node:http';

import { checkDatabaseHealth } from '../server/db.ts';

export default async function handler(
  _request: IncomingMessage,
  response: ServerResponse,
) {
  response.setHeader('content-type', 'application/json; charset=utf-8');
  response.setHeader('cache-control', 'no-store');

  try {
    await checkDatabaseHealth();
    response.statusCode = 200;
    response.end(JSON.stringify({ status: 'ok', database: 'connected' }));
  } catch (error) {
    console.error(
      '[api] database health check failed:',
      error instanceof Error ? error.message : error,
    );
    response.statusCode = 503;
    response.end(
      JSON.stringify({ status: 'error', database: 'unavailable' }),
    );
  }
}
