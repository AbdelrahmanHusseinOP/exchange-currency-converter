import { createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { MAX_FAVORITES, MAX_LOG_ENTRIES } from '@/lib/constants';
import { getEnv } from './env';
import { currencyCodeSchema } from './validate';

export const COOKIE_NAME = 'fx_store';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const MAX_COOKIE_BYTES = 3800;

const pairSchema = z.object({ from: currencyCodeSchema, to: currencyCodeSchema });

const storeSchema = z.object({
  favorites: z.array(pairSchema).max(MAX_FAVORITES),
  log: z
    .array(
      pairSchema.extend({
        id: z.string().min(1).max(32),
        amount: z.number().finite().nonnegative(),
        rate: z.number().finite().positive(),
        result: z.number().finite().nonnegative(),
        at: z.iso.datetime(),
      }),
    )
    .max(MAX_LOG_ENTRIES),
});

export type Store = z.infer<typeof storeSchema>;

export const emptyStore = (): Store => ({ favorites: [], log: [] });

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function encodeStore(store: Store, secret = getEnv().COOKIE_SECRET): string {
  const trimmed: Store = { favorites: store.favorites, log: [...store.log] };
  let payload = Buffer.from(JSON.stringify(trimmed)).toString('base64url');
  while (payload.length > MAX_COOKIE_BYTES && trimmed.log.length > 0) {
    trimmed.log.pop();
    payload = Buffer.from(JSON.stringify(trimmed)).toString('base64url');
  }
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeStore(value: string | undefined, secret = getEnv().COOKIE_SECRET): Store {
  if (!value) return emptyStore();
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return emptyStore();

  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return emptyStore();
  }

  try {
    const parsed = storeSchema.safeParse(
      JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')),
    );
    return parsed.success ? parsed.data : emptyStore();
  } catch {
    return emptyStore();
  }
}

type RequestWithCookies = IncomingMessage & { cookies: Partial<Record<string, string>> };

export function readStore(req: RequestWithCookies): Store {
  return decodeStore(req.cookies[COOKIE_NAME]);
}

export function writeStore(res: ServerResponse, store: Store): void {
  const attributes = [
    `${COOKIE_NAME}=${encodeStore(store)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${MAX_AGE_SECONDS}`,
  ];
  if (process.env.NODE_ENV === 'production') attributes.push('Secure');
  res.setHeader('Set-Cookie', attributes.join('; '));
}
