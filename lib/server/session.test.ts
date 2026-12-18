import { describe, expect, it } from 'vitest';
import { decodeStore, emptyStore, encodeStore, type Store } from './session';

const SECRET = 'test-secret-that-is-at-least-32-characters-long';

const store: Store = {
  favorites: [{ from: 'USD', to: 'EUR' }],
  log: [
    {
      id: 'abc123',
      from: 'USD',
      to: 'EUR',
      amount: 100,
      rate: 0.9,
      result: 90,
      at: '2026-12-18T10:00:00.000Z',
    },
  ],
};

describe('session store', () => {
  it('round-trips a signed store', () => {
    expect(decodeStore(encodeStore(store, SECRET), SECRET)).toEqual(store);
  });

  it('rejects a tampered payload', () => {
    const [, signature] = encodeStore(store, SECRET).split('.');
    const forged = Buffer.from(
      JSON.stringify({ ...store, favorites: [{ from: 'GBP', to: 'JPY' }] }),
    ).toString('base64url');
    expect(decodeStore(`${forged}.${signature}`, SECRET)).toEqual(emptyStore());
  });

  it('rejects a cookie signed with a different secret', () => {
    const cookie = encodeStore(store, SECRET);
    expect(decodeStore(cookie, `${SECRET}-rotated`)).toEqual(emptyStore());
  });

  it('returns an empty store for missing or malformed cookies', () => {
    expect(decodeStore(undefined, SECRET)).toEqual(emptyStore());
    expect(decodeStore('garbage', SECRET)).toEqual(emptyStore());
  });

  it('drops the oldest log entries to stay under the cookie size limit', () => {
    const big: Store = {
      favorites: [],
      log: Array.from({ length: 20 }, (_, index) => ({
        id: `id-${index}-${'x'.repeat(26)}`,
        from: 'USD',
        to: 'EUR',
        amount: 123456789.123,
        rate: 0.912345678,
        result: 112633670.12345,
        at: '2026-12-18T10:00:00.000Z',
      })),
    };
    const cookie = encodeStore(big, SECRET);
    expect(cookie.length).toBeLessThan(4000);
    const decoded = decodeStore(cookie, SECRET);
    expect(decoded.log.length).toBeLessThan(20);
    expect(decoded.log[0]).toEqual(big.log[0]);
  });
});
