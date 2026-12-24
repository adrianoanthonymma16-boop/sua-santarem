export type AppRoute = {
  path: string;
  segments: string[];
  query: URLSearchParams;
};

export function parseHash(hash: string): AppRoute {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart = '', queryPart = ''] = raw.split('?');
  const segments = pathPart
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
  return {
    path: `/${segments.join('/')}`,
    segments,
    query: new URLSearchParams(queryPart),
  };
}

export function navigate(path: string): void {
  const target = path.startsWith('/') ? path : `/${path}`;
  if (window.location.hash === `#${target}`) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = `#${target}`;
}

export function buildSearchPath(query: string, portal: string): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (portal && portal !== 'todos') params.set('portal', portal);
  const suffix = params.toString();
  return suffix ? `/buscar?${suffix}` : '/buscar';
}

export function buildLeisPath(
  query: string,
  tab: 'normas' | 'projetos' = 'normas',
  id?: number | null,
): string {
  const params = new URLSearchParams();
  params.set('tab', tab);
  if (query.trim()) params.set('q', query.trim());
  if (id != null && Number.isFinite(id) && id > 0) params.set('id', String(id));
  return `/leis?${params.toString()}`;
}
