import type { Context, MiddlewareHandler } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../context';
import { createCsrfToken, verifyCsrfToken } from './csrf';

export function requestId(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const id = crypto.randomUUID();
    c.set('requestId', id);
    c.header('X-Request-ID', id);
    await next();
  };
}

export function csrf(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (c.req.path.startsWith('/api')) {
      await next();
      return;
    }
    const settings = c.get('settings');
    const existing = getCookie(c, 'csrf');
    const valid = verifyCsrfToken(existing, settings.secretKey);
    const token = valid && existing ? existing : createCsrfToken(settings.secretKey);
    if (!valid || !existing) {
      setCookie(c, 'csrf', token, {
        httpOnly: true,
        sameSite: 'Lax',
        secure: settings.secureCookies,
        path: '/',
        maxAge: settings.sessionTtl,
      });
    }
    c.set('csrfToken', token);
    await next();
  };
}

export function csrfValid(c: Context<AppEnv>, formToken: string): boolean {
  const cookie = getCookie(c, 'csrf');
  const settings = c.get('settings');
  return Boolean(
    cookie && formToken && cookie === formToken && verifyCsrfToken(formToken, settings.secretKey),
  );
}
