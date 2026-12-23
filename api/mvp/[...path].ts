import type { IncomingMessage, ServerResponse } from 'node:http';

import { handleMvpRequest } from '../../server/mvp.ts';

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
) {
  if (request.method !== 'GET') {
    response.statusCode = 405;
    response.setHeader('content-type', 'application/json; charset=utf-8');
    response.end(JSON.stringify({ error: 'method_not_allowed' }));
    return;
  }

  const url = new URL(request.url ?? '/', 'http://localhost');
  const result = await handleMvpRequest(url);
  response.writeHead(result.status, result.headers);
  response.end(result.body);
}
