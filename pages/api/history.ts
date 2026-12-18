import { buildChart } from '@/lib/server/chart';
import { getCurrencies, getHistory } from '@/lib/server/fx';
import { apiHandler, cacheShared, sendBadRequest } from '@/lib/server/http';
import { firstIssue, historyQuerySchema, unsupported } from '@/lib/server/validate';
import type { History, Range } from '@/lib/types';

export default apiHandler({
  async GET(req, res) {
    const parsed = historyQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const { from, to } = parsed.data;
    const range = parsed.data.range as Range;
    const problem = unsupported(await getCurrencies(), [from, to]);
    if (problem) return sendBadRequest(res, problem);

    const body: History = {
      from,
      to,
      range,
      chart: buildChart(await getHistory({ from, to }, range), range),
    };
    cacheShared(res, 1800);
    res.status(200).json(body);
  },
});
