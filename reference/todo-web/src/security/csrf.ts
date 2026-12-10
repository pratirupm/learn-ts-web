import { randomBytes, timingSafeEqual } from 'node:crypto';

function sign(raw: string, secret: string): string {
  return new Bun.CryptoHasher('sha256', secret).update(raw).digest('base64url');
}

export function createCsrfToken(secret: string): string {
  const raw = randomBytes(24).toString('base64url');
  return `${raw}.${sign(raw, secret)}`;
}

export function verifyCsrfToken(token: string | undefined, secret: string): boolean {
  if (!token) return false;
  const index = token.lastIndexOf('.');
  if (index <= 0 || index === token.length - 1) return false;
  const raw = token.slice(0, index);
  const given = token.slice(index + 1);
  const expected = sign(raw, secret);
  const givenBytes = Buffer.from(given);
  const expectedBytes = Buffer.from(expected);
  return givenBytes.length === expectedBytes.length && timingSafeEqual(givenBytes, expectedBytes);
}
