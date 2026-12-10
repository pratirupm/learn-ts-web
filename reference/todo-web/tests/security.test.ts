import { expect, test } from 'bun:test';
import { createCsrfToken, verifyCsrfToken } from '../src/security/csrf';
import { RateLimiter } from '../src/security/rate-limit';
import { hashToken, nowSeconds, randomToken } from '../src/security/tokens';

test('CSRF tokens round-trip and reject tampering', () => {
  const secret = 'a test secret that is long enough for HMAC';
  const token = createCsrfToken(secret);
  expect(verifyCsrfToken(token, secret)).toBe(true);
  expect(verifyCsrfToken(`${token}x`, secret)).toBe(false);
  expect(verifyCsrfToken('nonsense', secret)).toBe(false);
  expect(verifyCsrfToken(undefined, secret)).toBe(false);
});

test('rate limiter allows up to the limit and resets after the window', () => {
  let now = 1_000_000;
  const limiter = new RateLimiter(() => now);
  for (let i = 0; i < 3; i++) expect(limiter.allow('key', 3, 60)).toBe(true);
  expect(limiter.allow('key', 3, 60)).toBe(false);
  expect(limiter.allow('other', 3, 60)).toBe(true);
  now += 60_001;
  expect(limiter.allow('key', 3, 60)).toBe(true);
  limiter.reset();
  expect(limiter.allow('key', 3, 60)).toBe(true);
});

test('tokens are random and hash deterministically', () => {
  const a = randomToken('todo_');
  const b = randomToken('todo_');
  expect(a).not.toBe(b);
  expect(a.startsWith('todo_')).toBe(true);
  expect(hashToken(a)).toBe(hashToken(a));
  expect(hashToken(a)).not.toBe(hashToken(b));
  expect(nowSeconds(1_700_000_000_500)).toBe(1_700_000_000);
});
