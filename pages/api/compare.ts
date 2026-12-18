import { getCurrencies } from '@/lib/server/fx';
import { apiHandler, cacheShared, sendBadRequest } from '@/lib/server/http';
import { compare } from '@/lib/server/services';
import { compareQuerySchema, firstIssue, unsupported } from '@/lib/server/validate';

export default apiHandler({
  async GET(req, res) {
    const parsed = compareQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendBadRequest(res, firstIssue(parsed.error));

    const { from, amount, to } = parsed.data;
    const currencies = await getCurrencies();
    const problem = unsupported(currencies, [from, ...to]);
    if (problem) return sendBadRequest(res, problem);

    cacheShared(res, 300);
    res.status(200).json(await compare(currencies, from, amount, to));
  },
});
