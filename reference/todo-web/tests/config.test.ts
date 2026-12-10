import { expect, test } from 'bun:test';
import { loadSettings, makeSettings } from '../src/config';

test('loadSettings parses the environment', () => {
  const settings = loadSettings({
    APP_ENV: 'production',
    PORT: '4000',
    DATABASE_PATH: '/data/todos.db',
    SECRET_KEY: 'a production secret that is long enough',
    BASE_URL: 'https://todo.example',
    SECURE_COOKIES: 'true',
    TRUST_PROXY: 'true',
    SESSION_TTL: '60',
    RESET_TTL: '30',
    ARGON2_MEMORY_COST: '8192',
    ARGON2_TIME_COST: '1',
    LOG_FORMAT: 'json',
    LOG_LEVEL: 'warn',
  });
  expect(settings.appEnv).toBe('production');
  expect(settings.port).toBe(4000);
  expect(settings.databasePath).toBe('/data/todos.db');
  expect(settings.secureCookies).toBe(true);
  expect(settings.trustProxy).toBe(true);
  expect(settings.sessionTtl).toBe(60);
  expect(settings.logFormat).toBe('json');
});

test('loadSettings rejects an invalid secret and port', () => {
  expect(() => loadSettings({ SECRET_KEY: 'short' })).toThrow('Invalid environment');
  expect(() => loadSettings({ PORT: 'nope' })).toThrow('Invalid environment');
});

test('makeSettings returns safe test defaults', () => {
  const settings = makeSettings({ port: 3999 });
  expect(settings.appEnv).toBe('test');
  expect(settings.port).toBe(3999);
  expect(settings.logLevel).toBe('silent');
  expect(settings.argon2MemoryCost).toBe(8192);
});
