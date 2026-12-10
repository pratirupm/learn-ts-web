import { z } from 'zod';

const booleanFromEnv = (fallback: boolean) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? fallback : value === 'true'));

const EnvSchema = z.object({
  APP_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_PATH: z.string().min(1).default('./todos.db'),
  SECRET_KEY: z.string().min(32).default('dev-only-change-me-at-least-32-bytes'),
  BASE_URL: z.string().url().default('http://127.0.0.1:3000'),
  SECURE_COOKIES: booleanFromEnv(false),
  TRUST_PROXY: booleanFromEnv(false),
  SESSION_TTL: z.coerce
    .number()
    .int()
    .positive()
    .default(60 * 60 * 24 * 14),
  RESET_TTL: z.coerce
    .number()
    .int()
    .positive()
    .default(60 * 60),
  ARGON2_MEMORY_COST: z.coerce.number().int().min(8).default(19456),
  ARGON2_TIME_COST: z.coerce.number().int().min(1).default(2),
  LOG_FORMAT: z.enum(['text', 'json']).default('text'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
});

export type Settings = {
  appEnv: 'development' | 'test' | 'production';
  port: number;
  databasePath: string;
  secretKey: string;
  baseUrl: string;
  secureCookies: boolean;
  trustProxy: boolean;
  sessionTtl: number;
  resetTtl: number;
  argon2MemoryCost: number;
  argon2TimeCost: number;
  logFormat: 'text' | 'json';
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'silent';
};

export function loadSettings(env: Record<string, string | undefined> = Bun.env): Settings {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment: ${details}`);
  }
  const value = parsed.data;
  return {
    appEnv: value.APP_ENV,
    port: value.PORT,
    databasePath: value.DATABASE_PATH,
    secretKey: value.SECRET_KEY,
    baseUrl: value.BASE_URL,
    secureCookies: value.SECURE_COOKIES,
    trustProxy: value.TRUST_PROXY,
    sessionTtl: value.SESSION_TTL,
    resetTtl: value.RESET_TTL,
    argon2MemoryCost: value.ARGON2_MEMORY_COST,
    argon2TimeCost: value.ARGON2_TIME_COST,
    logFormat: value.LOG_FORMAT,
    logLevel: value.LOG_LEVEL,
  };
}

export function makeSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    appEnv: 'test',
    port: 3000,
    databasePath: './todos.db',
    secretKey: 'test-secret-key-at-least-32-bytes-long',
    baseUrl: 'http://test',
    secureCookies: false,
    trustProxy: false,
    sessionTtl: 60 * 60 * 24 * 14,
    resetTtl: 60 * 60,
    argon2MemoryCost: 8192,
    argon2TimeCost: 1,
    logFormat: 'text',
    logLevel: 'silent',
    ...overrides,
  };
}
