import { TICKER_PAIRS } from '@/lib/constants';
import { getTicker } from '@/lib/server/fx';
import { apiHandler, cacheShared } from '@/lib/server/http';

export default apiHandler({
  async GET(_req, res) {
    cacheShared(res, 600);
    res.status(200).json({ items: await getTicker(TICKER_PAIRS) });
  },
});
