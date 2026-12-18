import type { Pair, Range } from './types';

export const RANGES: Range[] = ['1D', '1W', '1M', '3M', '1Y', '5Y'];

export const DEFAULT_PAIR: Pair = { from: 'USD', to: 'EUR' };
export const DEFAULT_AMOUNT = 1000;
export const DEFAULT_RANGE: Range = '1M';

export const DEFAULT_COMPARE_TARGETS = ['EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF'];
export const MAX_COMPARE_TARGETS = 10;

export const MAX_FAVORITES = 10;
export const MAX_LOG_ENTRIES = 20;

export const MAX_AMOUNT = 1_000_000_000_000;

export const TICKER_PAIRS: Pair[] = [
  { from: 'EUR', to: 'USD' },
  { from: 'USD', to: 'JPY' },
  { from: 'GBP', to: 'USD' },
  { from: 'USD', to: 'CHF' },
  { from: 'EUR', to: 'GBP' },
  { from: 'AUD', to: 'USD' },
  { from: 'USD', to: 'CAD' },
  { from: 'NZD', to: 'USD' },
  { from: 'EUR', to: 'JPY' },
  { from: 'USD', to: 'CNY' },
  { from: 'USD', to: 'INR' },
  { from: 'USD', to: 'MXN' },
];
