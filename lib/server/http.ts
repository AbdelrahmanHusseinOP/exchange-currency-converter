import type { NextApiRequest, NextApiResponse } from 'next';
import { UpstreamError } from './fx';

type Method = 'GET' | 'POST' | 'DELETE';
type Handler = (req: NextApiRequest, res: NextApiResponse) => Promise<void> | void;

const MUTATING: Method[] = ['POST', 'DELETE'];

function isSameOrigin(req: NextApiRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) return req.headers['sec-fetch-site'] !== 'cross-site';
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function apiHandler(handlers: Partial<Record<Method, Handler>>) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const method = req.method as Method;
    const handler = handlers[method];
    if (!handler) {
      res.setHeader('Allow', Object.keys(handlers).join(', '));
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }
    if (MUTATING.includes(method) && !isSameOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof UpstreamError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      console.error('[api]', req.url, error);
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  };
}

export function sendBadRequest(res: NextApiResponse, message: string): void {
  res.status(400).json({ error: message });
}

export function cacheShared(res: NextApiResponse, seconds: number): void {
  res.setHeader(
    'Cache-Control',
    `public, s-maxage=${seconds}, stale-while-revalidate=${seconds * 6}`,
  );
}

export function noStore(res: NextApiResponse): void {
  res.setHeader('Cache-Control', 'private, no-store');
}
