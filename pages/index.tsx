import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { Dashboard } from '@/components/Dashboard/Dashboard';
import type { FxInitialData } from '@/context/FxContext';
import {
  DEFAULT_AMOUNT,
  DEFAULT_COMPARE_TARGETS,
  DEFAULT_PAIR,
  DEFAULT_RANGE,
  TICKER_PAIRS,
} from '@/lib/constants';
import { buildChart } from '@/lib/server/chart';
import { getCurrencies, getHistory, getRate, getTicker } from '@/lib/server/fx';
import { compare, withRates } from '@/lib/server/services';
import { readStore } from '@/lib/server/session';
import { amountSchema, currencyCodeSchema, rangeSchema } from '@/lib/server/validate';
import type { CurrencyMap, Range } from '@/lib/types';

interface HomeProps {
  initial: FxInitialData;
}

export default function Home({ initial }: HomeProps) {
  const { from, to } = initial.pair;
  return (
    <>
      <Head>
        <title>{`${from}/${to} · FX Checker`}</title>
        <meta
          name="description"
          content="Convert currencies with live ECB exchange rates, rate history, comparisons, favorites and a conversion log."
        />
      </Head>
      <Dashboard />
    </>
  );
}

function pickCurrency(value: unknown, currencies: CurrencyMap, fallback: string): string {
  const parsed = currencyCodeSchema.safeParse(value);
  return parsed.success && parsed.data in currencies ? parsed.data : fallback;
}

function settled<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === 'fulfilled' ? result.value : fallback;
}

const RENDER_BUDGET_MS = 2500;

/** Resolves to null if the work is slower than the render budget; the client then loads it. */
function withinBudget<T>(promise: Promise<T>): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), RENDER_BUDGET_MS)),
  ]);
}

export const getServerSideProps: GetServerSideProps<HomeProps> = async ({ req, res, query }) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const store = readStore(req);

  let currencies: CurrencyMap = {};
  try {
    currencies = await getCurrencies();
  } catch {
    // Rendered below as an error banner; the page still loads.
  }

  const from = pickCurrency(query.from, currencies, DEFAULT_PAIR.from);
  const to = pickCurrency(query.to, currencies, DEFAULT_PAIR.to);
  const amountParsed = amountSchema.safeParse(query.amount);
  const amount = amountParsed.success ? amountParsed.data : DEFAULT_AMOUNT;
  const rangeParsed = rangeSchema.safeParse(query.range);
  const range = (rangeParsed.success ? rangeParsed.data : DEFAULT_RANGE) as Range;
  const compareTargets = DEFAULT_COMPARE_TARGETS.filter((code) => code !== from);

  const [rate, history, ticker, favorites, compareResult] = await Promise.allSettled([
    getRate({ from, to }),
    withinBudget(getHistory({ from, to }, range)),
    withinBudget(getTicker(TICKER_PAIRS)),
    withRates(store.favorites),
    compare(currencies, from, amount, compareTargets),
  ]);

  const rateValue = settled(rate, null);
  const historyValue = settled(history, null);

  return {
    props: {
      initial: {
        currencies,
        pair: { from, to },
        amount,
        range,
        conversion: rateValue
          ? {
              from,
              to,
              amount,
              rate: rateValue.rate,
              result: amount * rateValue.rate,
              date: rateValue.date,
            }
          : null,
        history: historyValue ? { from, to, range, chart: buildChart(historyValue, range) } : null,
        ticker: settled(ticker, null) ?? [],
        favorites: settled(
          favorites,
          store.favorites.map((pair) => ({ ...pair, rate: null })),
        ),
        log: store.log,
        compareTargets,
        compare: settled(compareResult, null),
        error: rateValue
          ? null
          : 'Live rates are temporarily unavailable. Please try again shortly.',
      },
    },
  };
};
