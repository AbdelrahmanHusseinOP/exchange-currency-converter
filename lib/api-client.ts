import type {
  CompareResult,
  Conversion,
  Favorite,
  History,
  LogEntry,
  Pair,
  Range,
  TickerItem,
} from './types';

export class ApiRequestError extends Error {}

async function call<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string> } = {},
): Promise<T> {
  const { query, ...rest } = init;
  const url = query ? `${path}?${new URLSearchParams(query)}` : path;
  const response = await fetch(url, {
    ...rest,
    headers: rest.body ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'same-origin',
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new ApiRequestError(data.error ?? 'Request failed.');
  return data;
}

export const api = {
  convert: (pair: Pair, amount: number, signal?: AbortSignal) =>
    call<Conversion>('/api/convert', { query: { ...pair, amount: String(amount) }, signal }),

  history: (pair: Pair, range: Range, signal?: AbortSignal) =>
    call<History>('/api/history', { query: { ...pair, range }, signal }),

  compare: (from: string, amount: number, targets: string[], signal?: AbortSignal) =>
    call<CompareResult>('/api/compare', {
      query: { from, amount: String(amount), to: targets.join(',') },
      signal,
    }),

  ticker: (signal?: AbortSignal) => call<{ items: TickerItem[] }>('/api/ticker', { signal }),

  addFavorite: (pair: Pair) =>
    call<{ favorites: Favorite[] }>('/api/favorites', {
      method: 'POST',
      body: JSON.stringify(pair),
    }),

  removeFavorite: (pair: Pair) =>
    call<{ favorites: Favorite[] }>('/api/favorites', { method: 'DELETE', query: { ...pair } }),

  addLog: (pair: Pair, amount: number) =>
    call<{ log: LogEntry[] }>('/api/log', {
      method: 'POST',
      body: JSON.stringify({ ...pair, amount }),
    }),

  deleteLog: (id?: string) =>
    call<{ log: LogEntry[] }>('/api/log', {
      method: 'DELETE',
      query: id ? { id } : undefined,
    }),
};
