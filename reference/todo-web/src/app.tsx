import { serveStatic } from '@hono/bun';
import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { jsxRenderer } from 'hono/jsx-renderer';
import { apiRoutes } from './api/routes';
import type { Settings } from './config';
import type { AppEnv, AppServices } from './context';
import { AppDatabase } from './db';
import { DomainError } from './domain/errors';
import { createLogger, type Logger } from './log';
import { securityHeaders } from './security/headers';
import { RateLimiter } from './security/rate-limit';
import { csrf, requestId } from './security/request';
import { AuthService } from './services/auth';
import { ConsoleMailer, type Mailer } from './services/mailer';
import { SessionService } from './services/sessions';
import { TaskService } from './services/tasks';
import { TokenService } from './services/tokens';
import { ErrorPage } from './web/components/error';
import { Layout } from './web/components/layout';
import { webRoutes } from './web/routes';

export type CreateAppOptions = {
  mailer?: Mailer;
  now?: () => number;
  rateLimiter?: RateLimiter;
  logger?: Logger;
};

export type AppHandle = {
  app: Hono<AppEnv>;
  db: AppDatabase;
  services: AppServices;
  close: () => void;
};

export function createApp(settings: Settings, options: CreateAppOptions = {}): AppHandle {
  const database = new AppDatabase(settings.databasePath);
  const now = options.now ?? (() => Date.now());
  const mailer = options.mailer ?? new ConsoleMailer(settings.appEnv !== 'production');
  const logger = options.logger ?? createLogger(settings);
  const services: AppServices = {
    tasks: new TaskService(database, now),
    auth: new AuthService(database, settings, mailer, now),
    sessions: new SessionService(database, settings, now),
    tokens: new TokenService(database, now),
    mailer,
    rateLimiter: options.rateLimiter ?? new RateLimiter(now),
  };

  const app = new Hono<AppEnv>();

  app.use('*', requestId());
  app.use('*', securityHeaders());
  app.use('*', async (c, next) => {
    c.set('settings', settings);
    c.set('db', database);
    c.set('services', services);
    await next();
  });
  app.use('*', async (c, next) => {
    const started = performance.now();
    await next();
    logger.info('request', {
      request_id: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      duration_ms: Math.round((performance.now() - started) * 10) / 10,
      user_id: c.get('user')?.id ?? null,
    });
  });
  app.use(
    '*',
    jsxRenderer(({ children, title }) => <Layout title={title}>{children}</Layout>),
  );

  app.get('/health', (c) => c.text('ok'));
  app.use(
    '/static/*',
    serveStatic({
      root: './src/static',
      rewriteRequestPath: (path) => path.replace(/^\/static/, ''),
    }),
  );

  app.use('*', csrf());
  app.use('*', async (c, next) => {
    const raw = getCookie(c, 'session');
    const found = services.sessions.getUser(raw);
    c.set('user', found?.user ?? null);
    await next();
  });

  app.route('/', webRoutes);
  app.route('/api', apiRoutes);

  app.notFound((c) => {
    if (c.req.path.startsWith('/api')) {
      return c.json(
        { error: { code: 'not_found', message: 'That API route does not exist.' } },
        404,
      );
    }
    c.status(404);
    return c.render(
      <ErrorPage status={404} message="That page does not exist." requestId={c.get('requestId')} />,
      { title: '404' },
    );
  });

  app.onError((error, c) => {
    logger.error('request failed', {
      request_id: c.get('requestId'),
      path: c.req.path,
      error: error.message,
    });
    const status = error instanceof DomainError ? error.status : 500;
    const message = status === 500 ? 'Something went wrong.' : error.message;
    if (c.req.path.startsWith('/api')) {
      return c.json(
        {
          error: {
            code: error instanceof DomainError ? error.code : 'internal_error',
            message,
          },
        },
        status as 400,
      );
    }
    c.status(status as 400);
    return c.render(
      <ErrorPage status={status} message={message} requestId={c.get('requestId')} />,
      { title: String(status) },
    );
  });

  return {
    app,
    db: database,
    services,
    close: () => database.close(),
  };
}
