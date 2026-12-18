import { describe, expect, it } from 'vitest';
import {
  compareQuerySchema,
  convertQuerySchema,
  historyQuerySchema,
  unsupported,
} from './validate';

describe('validators', () => {
  it('normalizes currency codes and coerces amounts', () => {
    expect(convertQuerySchema.parse({ from: 'usd', to: ' eur ', amount: '12.5' })).toEqual({
      from: 'USD',
      to: 'EUR',
      amount: 12.5,
    });
  });

  it('rejects bad codes, negative and huge amounts', () => {
    expect(convertQuerySchema.safeParse({ from: 'US', to: 'EUR', amount: '1' }).success).toBe(
      false,
    );
    expect(convertQuerySchema.safeParse({ from: 'USD', to: 'EUR', amount: '-1' }).success).toBe(
      false,
    );
    expect(convertQuerySchema.safeParse({ from: 'USD', to: 'EUR', amount: '1e20' }).success).toBe(
      false,
    );
    expect(convertQuerySchema.safeParse({ from: 'USD', to: 'EUR', amount: 'abc' }).success).toBe(
      false,
    );
  });

  it('only accepts known ranges', () => {
    expect(historyQuerySchema.safeParse({ from: 'USD', to: 'EUR', range: '5Y' }).success).toBe(
      true,
    );
    expect(historyQuerySchema.safeParse({ from: 'USD', to: 'EUR', range: '10Y' }).success).toBe(
      false,
    );
  });

  it('splits compare targets', () => {
    expect(compareQuerySchema.parse({ from: 'USD', amount: '1', to: 'eur,gbp' }).to).toEqual([
      'EUR',
      'GBP',
    ]);
  });

  it('flags currencies the provider does not support', () => {
    const currencies = { USD: 'US Dollar', EUR: 'Euro' };
    expect(unsupported(currencies, ['USD', 'EUR'])).toBeNull();
    expect(unsupported(currencies, ['USD', 'XYZ'])).toBe('Unsupported currency: XYZ.');
  });
});
