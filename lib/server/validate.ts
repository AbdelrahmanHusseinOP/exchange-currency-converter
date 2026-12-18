import { z } from 'zod';
import { MAX_AMOUNT, MAX_COMPARE_TARGETS, RANGES } from '@/lib/constants';
import type { CurrencyMap } from '@/lib/types';

export const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code.');

export const amountSchema = z.coerce
  .number({ error: 'Amount must be a number.' })
  .finite()
  .min(0, 'Amount cannot be negative.')
  .max(MAX_AMOUNT, 'Amount is too large.');

export const rangeSchema = z.enum(RANGES as [string, ...string[]]);

export const pairSchema = z.object({ from: currencyCodeSchema, to: currencyCodeSchema });

export const convertQuerySchema = pairSchema.extend({ amount: amountSchema });

export const historyQuerySchema = pairSchema.extend({ range: rangeSchema });

export const compareQuerySchema = z.object({
  from: currencyCodeSchema,
  amount: amountSchema,
  to: z
    .string()
    .transform((value) => value.split(',').filter(Boolean))
    .pipe(z.array(currencyCodeSchema).min(1).max(MAX_COMPARE_TARGETS)),
});

export const logBodySchema = convertQuerySchema;

export const logDeleteQuerySchema = z.object({ id: z.string().min(1).max(32).optional() });

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid request.';
}

export function unsupported(currencies: CurrencyMap, codes: string[]): string | null {
  const unknown = codes.find((code) => !(code in currencies));
  return unknown ? `Unsupported currency: ${unknown}.` : null;
}
