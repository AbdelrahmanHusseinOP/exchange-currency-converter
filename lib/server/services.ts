import type { CompareResult, CurrencyMap, Favorite, Pair } from '@/lib/types';
import { getLatest } from './fx';

export async function withRates(favorites: Pair[]): Promise<Favorite[]> {
  const byBase = new Map<string, string[]>();
  for (const { from, to } of favorites) byBase.set(from, [...(byBase.get(from) ?? []), to]);

  const ratesByBase = new Map<string, Record<string, number>>();
  await Promise.all(
    [...byBase].map(async ([base, quotes]) => {
      try {
        ratesByBase.set(base, (await getLatest(base, quotes)).rates);
      } catch {
        ratesByBase.set(base, {});
      }
    }),
  );

  return favorites.map((pair) => ({
    ...pair,
    rate: ratesByBase.get(pair.from)?.[pair.to] ?? null,
  }));
}

export async function compare(
  currencies: CurrencyMap,
  from: string,
  amount: number,
  targets: string[],
): Promise<CompareResult> {
  const { date, rates } = await getLatest(from, targets);
  return {
    from,
    amount,
    date,
    rows: targets
      .filter((code) => rates[code] !== undefined)
      .map((code) => {
        const rate = rates[code]!;
        return { code, name: currencies[code] ?? code, rate, result: amount * rate };
      }),
  };
}
