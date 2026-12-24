import { useState } from 'react';

export type PaginationState<T> = {
  page: number;
  pageCount: number;
  pageItems: T[];
  start: number;
  end: number;
  total: number;
  setPage: (page: number) => void;
};

/**
 * Client-side pagination that resets to page 1 when the reset key changes
 * (for example, after a filter or tab switch) without an extra effect render.
 */
export function usePagination<T>(
  items: T[],
  pageSize: number,
  resetKey: string | number = '',
): PaginationState<T> {
  const [state, setState] = useState<{
    key: string | number;
    page: number;
  }>({ key: resetKey, page: 1 });

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const rawPage = state.key === resetKey ? state.page : 1;
  const page = Math.min(Math.max(1, rawPage), pageCount);
  const start = items.length === 0 ? 0 : (page - 1) * pageSize;
  const end = Math.min(start + pageSize, items.length);
  const pageItems = items.slice(start, end);

  const setPage = (next: number) => {
    setState({
      key: resetKey,
      page: Math.min(Math.max(1, next), pageCount),
    });
  };

  return { page, pageCount, pageItems, start, end, total: items.length, setPage };
}
