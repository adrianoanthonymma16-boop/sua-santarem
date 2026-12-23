export type ApiHealth =
  | { status: 'ok'; database: 'connected' }
  | { status: 'error'; database: 'unavailable' };

export async function fetchApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const response = await fetch('/api/health', { signal });

  if (!response.ok) {
    return { status: 'error', database: 'unavailable' };
  }

  return (await response.json()) as ApiHealth;
}
