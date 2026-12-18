import { getCurrencies, getRate } from '@/lib/server/fx';
import { apiHandler, cacheShared, sendBadRequest } from '@/lib/server/http';
import { convertQuerySchema, firstIssue, unsupported } from '@/lib/server/validate';
import type { Conversion } from '@/lib/types';

export default apiHandler({
  async GET(req, res) {
    const parsed = convertQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const { from, to, amount } = parsed.data;
    const problem = unsupported(await getCurrencies(), [from, to]);
    if (problem) return sendBadRequest(res, problem);

    const { rate, date } = await getRate({ from, to });
    const body: Conversion = { from, to, amount, rate, result: amount * rate, date };
    cacheShared(res, 300);
    res.status(200).json(body);
  },
});
