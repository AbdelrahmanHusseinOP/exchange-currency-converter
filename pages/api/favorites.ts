import { MAX_FAVORITES } from '@/lib/constants';
import { getCurrencies } from '@/lib/server/fx';
import { apiHandler, noStore, sendBadRequest } from '@/lib/server/http';
import { withRates } from '@/lib/server/services';
import { readStore, writeStore } from '@/lib/server/session';
import { firstIssue, pairSchema, unsupported } from '@/lib/server/validate';

const samePair = (a: { from: string; to: string }, b: { from: string; to: string }) =>
  a.from === b.from && a.to === b.to;

export default apiHandler({
  async GET(req, res) {
    noStore(res);
    res.status(200).json({ favorites: await withRates(readStore(req).favorites) });
  },

  async POST(req, res) {
    const parsed = pairSchema.safeParse(req.body);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));
    const problem = unsupported(await getCurrencies(), [parsed.data.from, parsed.data.to]);
    if (problem) return sendBadRequest(res, problem);

    const store = readStore(req);
    if (!store.favorites.some((pair) => samePair(pair, parsed.data))) {
      if (store.favorites.length >= MAX_FAVORITES) {
        return sendBadRequest(res, `You can pin up to ${MAX_FAVORITES} favorite pairs.`);
      }
      store.favorites = [parsed.data, ...store.favorites];
    }
    writeStore(res, store);
    noStore(res);
    res.status(200).json({ favorites: await withRates(store.favorites) });
  },

  async DELETE(req, res) {
    const parsed = pairSchema.safeParse(req.query);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const store = readStore(req);
    store.favorites = store.favorites.filter((pair) => !samePair(pair, parsed.data));
    writeStore(res, store);
    noStore(res);
    res.status(200).json({ favorites: await withRates(store.favorites) });
  },
});
