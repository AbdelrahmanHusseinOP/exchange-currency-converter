import type { CurrencyMap, Pair, Range, SeriesPoint, TickerItem } from '@/lib/types';
import { getEnv } from './env';

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'UpstreamError';
  }
}

/** ECB reference rates are published against EUR; every other pair is a cross rate. */
const ANCHOR = 'EUR';

const MINUTE = 60_000;
const TTL = {
  currencies: 24 * 60 * MINUTE,
  latest: 10 * MINUTE,
  series: 30 * MINUTE,
  staleRetry: MINUTE,
};

interface CacheEntry {
  expires: number;
  promise: Promise<unknown>;
  last?: unknown;
}

const cache = new Map<string, CacheEntry>();

/**
 * In-memory TTL cache that dedupes concurrent loads and, if a refresh fails,
 * keeps serving the last good value instead of surfacing the upstream outage.
 */
function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.promise as Promise<T>;

  const stale = hit?.last as T | undefined;
  const promise = load().then(
    (value) => {
      cache.set(key, { expires: Date.now() + ttl, promise: Promise.resolve(value), last: value });
      return value;
    },
    (error: unknown) => {
      if (stale === undefined) {
        cache.delete(key);
        throw error;
      }
      cache.set(key, {
        expires: Date.now() + TTL.staleRetry,
        promise: Promise.resolve(stale),
        last: stale,
      });
      return stale;
    },
  );
  cache.set(key, { expires: Date.now() + ttl, promise, last: stale });
  return promise;
}

async function request<T>(
  path: string,
  params: Record<string, string> = {},
  timeoutMs?: number,
): Promise<T> {
  const env = getEnv();
  const url = new URL(`${env.FX_API_BASE_URL.replace(/\/$/, '')}/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (env.FX_API_KEY) headers.Authorization = `Bearer ${env.FX_API_KEY}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(timeoutMs ?? env.FX_API_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new UpstreamError('Exchange-rate provider timed out.', 504);
    }
    throw new UpstreamError('Exchange-rate provider is unreachable.', 502);
  }

  if (response.status === 404 || response.status === 422) {
    throw new UpstreamError('No rates available for that request.', 404);
  }
  if (!response.ok) {
    throw new UpstreamError(`Exchange-rate provider responded with ${response.status}.`, 502);
  }
  return (await response.json()) as T;
}

type RateTable = Record<string, number>;

interface LatestResponse {
  date: string;
  rates: RateTable;
}

interface SeriesResponse {
  rates: Record<string, RateTable>;
}

function cross(table: RateTable, from: string, to: string): number | undefined {
  const fromRate = from === ANCHOR ? 1 : table[from];
  const toRate = to === ANCHOR ? 1 : table[to];
  if (fromRate === undefined || toRate === undefined) return undefined;
  return Number((toRate / fromRate).toPrecision(8));
}

export function getCurrencies(): Promise<CurrencyMap> {
  return cached('currencies', TTL.currencies, () => request<CurrencyMap>('currencies'));
}

function getLatestTable(): Promise<LatestResponse> {
  return cached('latest', TTL.latest, () => request<LatestResponse>('latest'));
}

function getAnchoredSeries(codes: string[], start: string): Promise<SeriesResponse> {
  const symbols = [...new Set(codes.filter((code) => code !== ANCHOR))].sort().join(',');
  return cached(`series:${symbols}:${start}`, TTL.series, () =>
    request<SeriesResponse>(
      `${start}..`,
      symbols ? { symbols } : {},
      getEnv().FX_API_SERIES_TIMEOUT_MS,
    ),
  );
}

export async function getLatest(
  base: string,
  symbols: string[],
): Promise<{ date: string; rates: Record<string, number> }> {
  const { date, rates: table } = await getLatestTable();
  const rates: Record<string, number> = {};
  for (const symbol of symbols) {
    const rate = cross(table, base, symbol);
    if (rate !== undefined) rates[symbol] = rate;
  }
  return { date, rates };
}

export async function getRate(pair: Pair): Promise<{ rate: number; date: string }> {
  const { date, rates } = await getLatest(pair.from, [pair.to]);
  const rate = rates[pair.to];
  if (rate === undefined) throw new UpstreamError(`No rate for ${pair.from}/${pair.to}.`, 404);
  return { rate, date };
}

function seriesFor(data: SeriesResponse, pair: Pair): SeriesPoint[] {
  return Object.keys(data.rates)
    .sort()
    .flatMap((date) => {
      const rate = cross(data.rates[date] ?? {}, pair.from, pair.to);
      return rate === undefined ? [] : [{ date, rate }];
    });
}

export async function getHistory(pair: Pair, range: Range): Promise<SeriesPoint[]> {
  const start = isoDate(rangeStart(range, new Date()));
  if (pair.from === pair.to) {
    return [
      { date: start, rate: 1 },
      { date: isoDate(new Date()), rate: 1 },
    ];
  }
  const points = seriesFor(await getAnchoredSeries([pair.from, pair.to], start), pair);
  return range === '1D' ? points.slice(-2) : points;
}

export async function getTicker(pairs: Pair[]): Promise<TickerItem[]> {
  const start = isoDate(rangeStart('1D', new Date()));
  const data = await getAnchoredSeries(
    pairs.flatMap((pair) => [pair.from, pair.to]),
    start,
  );
  return pairs.flatMap((pair) => {
    const values = seriesFor(data, pair).map((point) => point.rate);
    const last = values.at(-1);
    const previous = values.at(-2) ?? last;
    if (last === undefined || previous === undefined) return [];
    return [{ ...pair, rate: last, changePct: ((last - previous) / previous) * 100 }];
  });
}

export function rangeStart(range: Range, now: Date): Date {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  switch (range) {
    case '1D':
    case '1W':
      date.setUTCDate(date.getUTCDate() - 7);
      break;
    case '1M':
      date.setUTCMonth(date.getUTCMonth() - 1);
      break;
    case '3M':
      date.setUTCMonth(date.getUTCMonth() - 3);
      break;
    case '1Y':
      date.setUTCFullYear(date.getUTCFullYear() - 1);
      break;
    case '5Y':
      date.setUTCFullYear(date.getUTCFullYear() - 5);
      break;
  }
  return date;
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
