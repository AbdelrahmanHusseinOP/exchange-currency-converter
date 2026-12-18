import { z } from 'zod';

if (typeof window !== 'undefined') {
  throw new Error('lib/server/env must never be imported in the browser.');
}

const envSchema = z.object({
  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET must be at least 32 characters long.'),
  FX_API_BASE_URL: z.url().default('https://api.frankfurter.dev/v1'),
  FX_API_KEY: z
    .string()
    .optional()
    .transform((value) => (value ? value : undefined)),
  FX_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(8000),
  FX_API_SERIES_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(30000),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server environment configuration. ${issues}`);
  }
  cached = parsed.data;
  return cached;
}
