import { randomUUID } from 'node:crypto';
import { MAX_LOG_ENTRIES } from '@/lib/constants';
import { getCurrencies, getRate } from '@/lib/server/fx';
import { apiHandler, noStore, sendBadRequest } from '@/lib/server/http';
import { readStore, writeStore } from '@/lib/server/session';
import {
  firstIssue,
  logBodySchema,
  logDeleteQuerySchema,
  unsupported,
} from '@/lib/server/validate';

export default apiHandler({
  GET(req, res) {
    noStore(res);
    res.status(200).json({ log: readStore(req).log });
  },

  async POST(req, res) {
    const parsed = logBodySchema.safeParse(req.body);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const { from, to, amount } = parsed.data;
    const problem = unsupported(await getCurrencies(), [from, to]);
    if (problem) return sendBadRequest(res, problem);

    const { rate } = await getRate({ from, to });
    const store = readStore(req);
    const entry = {
      id: randomUUID().replace(/-/g, '').slice(0, 12),
      from,
      to,
      amount,
      rate,
      result: amount * rate,
      at: new Date().toISOString(),
    };
    store.log = [entry, ...store.log].slice(0, MAX_LOG_ENTRIES);
    writeStore(res, store);
    noStore(res);
    res.status(201).json({ log: store.log });
  },

  DELETE(req, res) {
    const parsed = logDeleteQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const store = readStore(req);
    store.log = parsed.data.id ? store.log.filter((entry) => entry.id !== parsed.data.id) : [];
    writeStore(res, store);
    noStore(res);
    res.status(200).json({ log: store.log });
  },
});
