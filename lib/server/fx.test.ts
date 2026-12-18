import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const LATEST = { date: '2026-12-17', rates: { USD: 1.25, GBP: 0.85, JPY: 180 } };

function mockFetch(handler: (url: URL) => unknown) {
  const fetchMock = vi.fn(async (input: URL | string) => {
    const body = handler(new URL(input));
    if (body instanceof Error) throw body;
    return new Response(JSON.stringify(body), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function loadFx() {
  vi.resetModules();
  return import('./fx');
}

beforeEach(() => {
  vi.stubEnv('COOKIE_SECRET', 'x'.repeat(32));
  vi.stubEnv('FX_API_BASE_URL', 'https://fx.test/v1');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('fx client', () => {
  it('derives cross rates from the EUR table with a single upstream call', async () => {
    const fetchMock = mockFetch(() => LATEST);
    const fx = await loadFx();

    const usd = await fx.getLatest('USD', ['EUR', 'GBP', 'USD']);
    expect(usd.rates.EUR).toBeCloseTo(0.8);
    expect(usd.rates.GBP).toBeCloseTo(0.68);
    expect(usd.rates.USD).toBe(1);

    expect((await fx.getRate({ from: 'GBP', to: 'JPY' })).rate).toBeCloseTo(211.7647, 3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('builds a pair series from EUR-anchored daily tables', async () => {
    mockFetch(() => ({
      rates: {
        '2026-12-16': { USD: 1.2, GBP: 0.8 },
        '2026-12-17': { USD: 1.25, GBP: 0.85 },
      },
    }));
    const fx = await loadFx();
    const ticker = await fx.getTicker([{ from: 'GBP', to: 'USD' }]);
    expect(ticker[0]?.rate).toBeCloseTo(1.4706, 4);
    expect(ticker[0]?.changePct).toBeCloseTo(-1.9608, 3);
  });

  it('serves the last good value when a refresh fails', async () => {
    vi.useFakeTimers();
    let fail = false;
    mockFetch(() => (fail ? new TypeError('network down') : LATEST));
    const fx = await loadFx();

    expect((await fx.getRate({ from: 'EUR', to: 'USD' })).rate).toBe(1.25);
    fail = true;
    vi.advanceTimersByTime(11 * 60_000);
    expect((await fx.getRate({ from: 'EUR', to: 'USD' })).rate).toBe(1.25);
  });

  it('raises an UpstreamError when there is nothing cached to fall back to', async () => {
    mockFetch(() => new TypeError('network down'));
    const fx = await loadFx();
    await expect(fx.getRate({ from: 'EUR', to: 'USD' })).rejects.toMatchObject({ status: 502 });
  });
});
