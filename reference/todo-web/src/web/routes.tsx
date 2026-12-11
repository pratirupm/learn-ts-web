import { type Context, Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../context';
import type { User } from '../db/schema';
import { Conflict, InvalidInput, NotFound, Unauthorized } from '../domain/errors';
import { apiTokenInputSchema, parseTaskFilter, validationErrors } from '../domain/models';
import { csrfValid } from '../security/request';
import { ForgotPage, LoginPage, MessagePage, ResetPage, SignupPage } from './components/auth';
import { ErrorPage } from './components/error';
import { DeleteTaskPage, EditTaskPage, TasksPage } from './components/tasks';
import { TokensPage } from './components/tokens';

const router = new Hono<AppEnv>();

function stringField(form: Record<string, string | File>, name: string): string {
  const value = form[name];
  return typeof value === 'string' ? value : '';
}

function clientKey(c: Context<AppEnv>): string {
  const settings = c.get('settings');
  if (settings.trustProxy) {
    const forwarded = c.req.header('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return 'local';
}

function setSessionCookie(c: Context<AppEnv>, raw: string): void {
  const settings = c.get('settings');
  setCookie(c, 'session', raw, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: settings.secureCookies,
    path: '/',
    maxAge: settings.sessionTtl,
  });
}

function clearSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, 'session', { path: '/' });
}

function safeNext(value: string | undefined): string {
  if (value?.startsWith('/') && !value.startsWith('//')) return value;
  return '/tasks';
}

function noticeText(value: string | undefined): string | undefined {
  if (value === 'created') return 'Account created. Log in to continue.';
  if (value === 'reset') return 'Password changed. Log in with the new password.';
  return undefined;
}

function renderError(c: Context<AppEnv>, status: number, message: string) {
  c.status(status as 400);
  return c.render(<ErrorPage status={status} message={message} requestId={c.get('requestId')} />, {
    title: String(status),
  });
}

function requireUser(c: Context<AppEnv>): User | Response {
  const user = c.get('user');
  if (user) return user;
  const target = c.req.path + (c.req.url.includes('?') ? new URL(c.req.url).search : '');
  return c.redirect(`/login?next=${encodeURIComponent(target)}`, 303);
}

async function readForm(c: Context<AppEnv>): Promise<Record<string, string | File>> {
  return c.req.parseBody();
}

router.get('/', (c) => c.redirect(c.get('user') ? '/tasks' : '/login', 303));

router.get('/signup', (c) =>
  c.render(<SignupPage csrfToken={c.get('csrfToken')} />, { title: 'Sign up' }),
);

router.post('/signup', async (c) => {
  const limiter = c.get('services').rateLimiter;
  if (!limiter.allow(`signup:${clientKey(c)}`, 5, 60)) {
    return renderError(c, 429, 'Too many signup attempts. Wait a minute and try again.');
  }
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const email = stringField(form, 'email');
  try {
    await c.get('services').auth.signup(email, stringField(form, 'password'));
  } catch (error) {
    if (error instanceof InvalidInput) {
      const message = error.errors.email ?? error.errors.password ?? error.message;
      c.status(422);
      return c.render(<SignupPage csrfToken={c.get('csrfToken')} error={message} email={email} />, {
        title: 'Sign up',
      });
    }
    if (error instanceof Conflict) {
      c.status(409);
      return c.render(
        <SignupPage
          csrfToken={c.get('csrfToken')}
          error="An account with that email already exists."
          email={email}
        />,
        { title: 'Sign up' },
      );
    }
    throw error;
  }
  return c.redirect('/login?notice=created', 303);
});

router.get('/login', (c) => {
  const notice = noticeText(c.req.query('notice'));
  return c.render(
    <LoginPage
      csrfToken={c.get('csrfToken')}
      notice={notice}
      next={safeNext(c.req.query('next'))}
    />,
    { title: 'Log in' },
  );
});

router.post('/login', async (c) => {
  const limiter = c.get('services').rateLimiter;
  if (!limiter.allow(`login:${clientKey(c)}`, 5, 60)) {
    return renderError(c, 429, 'Too many login attempts. Wait a minute and try again.');
  }
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const email = stringField(form, 'email');
  const next = safeNext(stringField(form, 'next'));
  const user = await c.get('services').auth.authenticate(email, stringField(form, 'password'));
  if (!user) {
    c.status(401);
    return c.render(
      <LoginPage
        csrfToken={c.get('csrfToken')}
        error="Email or password is incorrect."
        email={email}
        next={next}
      />,
      { title: 'Log in' },
    );
  }
  c.get('services').sessions.delete(getCookie(c, 'session'));
  const raw = c.get('services').sessions.create(user.id);
  setSessionCookie(c, raw);
  return c.redirect(next, 303);
});

router.post('/logout', async (c) => {
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  c.get('services').sessions.delete(getCookie(c, 'session'));
  clearSessionCookie(c);
  return c.redirect('/login', 303);
});

router.get('/forgot-password', (c) =>
  c.render(<ForgotPage csrfToken={c.get('csrfToken')} />, { title: 'Reset password' }),
);

router.post('/forgot-password', async (c) => {
  const limiter = c.get('services').rateLimiter;
  if (!limiter.allow(`forgot:${clientKey(c)}`, 3, 60)) {
    return renderError(c, 429, 'Too many reset requests. Wait a minute and try again.');
  }
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  try {
    await c.get('services').auth.requestReset(stringField(form, 'email'));
  } catch (error) {
    if (error instanceof InvalidInput) {
      const message = error.errors.email ?? error.message;
      c.status(422);
      return c.render(
        <ForgotPage
          csrfToken={c.get('csrfToken')}
          error={message}
          email={stringField(form, 'email')}
        />,
        { title: 'Reset password' },
      );
    }
    throw error;
  }
  return c.render(
    <MessagePage
      title="Check your email"
      message="If that address is registered, a reset link is on its way."
    />,
    { title: 'Check your email' },
  );
});

router.get('/reset-password/:raw', (c) => {
  const raw = c.req.param('raw');
  if (!c.get('services').auth.validateReset(raw)) {
    return renderError(c, 400, 'That reset link is invalid or has expired.');
  }
  return c.render(<ResetPage csrfToken={c.get('csrfToken')} token={raw} />, {
    title: 'Choose a password',
  });
});

router.post('/reset-password/:raw', async (c) => {
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const raw = c.req.param('raw');
  try {
    await c.get('services').auth.resetPassword(raw, stringField(form, 'password'));
  } catch (error) {
    if (error instanceof InvalidInput) {
      const message = error.errors.password ?? error.message;
      c.status(422);
      return c.render(<ResetPage csrfToken={c.get('csrfToken')} token={raw} error={message} />, {
        title: 'Choose a password',
      });
    }
    if (error instanceof Unauthorized) {
      return renderError(c, 400, 'That reset link is invalid or has expired.');
    }
    throw error;
  }
  return c.redirect('/login?notice=reset', 303);
});

router.get('/tasks', (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const filter = parseTaskFilter(c.req.query('filter'));
  const tasks = c.get('services').tasks.list(user.id, filter);
  const counts = c.get('services').tasks.counts(user.id);
  return c.render(
    <TasksPage tasks={tasks} filter={filter} counts={counts} csrfToken={c.get('csrfToken')} />,
    { title: 'Your tasks' },
  );
});

router.post('/tasks', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const title = stringField(form, 'title');
  const category = stringField(form, 'category');
  try {
    c.get('services').tasks.create(user.id, { title, category });
  } catch (error) {
    if (error instanceof InvalidInput) {
      const tasks = c.get('services').tasks.list(user.id, 'all');
      const counts = c.get('services').tasks.counts(user.id);
      const message = error.errors.title ?? error.errors.category ?? error.message;
      c.status(422);
      return c.render(
        <TasksPage
          tasks={tasks}
          filter="all"
          counts={counts}
          csrfToken={c.get('csrfToken')}
          error={message}
          draftTitle={title}
          draftCategory={category}
        />,
        { title: 'Your tasks' },
      );
    }
    throw error;
  }
  return c.redirect('/tasks', 303);
});

router.get('/tasks/:id/edit', (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const taskId = Number(c.req.param('id'));
  try {
    const task = c.get('services').tasks.get(user.id, taskId);
    return c.render(<EditTaskPage task={task} csrfToken={c.get('csrfToken')} />, {
      title: 'Edit task',
    });
  } catch (error) {
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
});

router.post('/tasks/:id', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const taskId = Number(c.req.param('id'));
  const title = stringField(form, 'title');
  const category = stringField(form, 'category');
  try {
    c.get('services').tasks.update(user.id, taskId, { title, category });
  } catch (error) {
    if (error instanceof InvalidInput) {
      const task = c.get('services').tasks.get(user.id, taskId);
      const message = error.errors.title ?? error.errors.category ?? error.message;
      c.status(422);
      return c.render(
        <EditTaskPage
          task={task}
          csrfToken={c.get('csrfToken')}
          error={message}
          draftTitle={title}
          draftCategory={category}
        />,
        { title: 'Edit task' },
      );
    }
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
  return c.redirect('/tasks', 303);
});

router.get('/tasks/:id/delete', (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const taskId = Number(c.req.param('id'));
  try {
    const task = c.get('services').tasks.get(user.id, taskId);
    return c.render(<DeleteTaskPage task={task} csrfToken={c.get('csrfToken')} />, {
      title: 'Delete task',
    });
  } catch (error) {
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
});

router.post('/tasks/:id/toggle', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const taskId = Number(c.req.param('id'));
  try {
    c.get('services').tasks.toggle(user.id, taskId);
  } catch (error) {
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
  return c.redirect('/tasks', 303);
});

router.post('/tasks/:id/delete', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const taskId = Number(c.req.param('id'));
  try {
    c.get('services').tasks.remove(user.id, taskId);
  } catch (error) {
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
  return c.redirect('/tasks', 303);
});

router.get('/tokens', (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const tokens = c.get('services').tokens.list(user.id);
  return c.render(<TokensPage tokens={tokens} csrfToken={c.get('csrfToken')} />, {
    title: 'API tokens',
  });
});

router.post('/tokens', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  const parsed = apiTokenInputSchema.safeParse({
    name: stringField(form, 'name'),
    write: stringField(form, 'write') === '1',
  });
  if (!parsed.success) {
    const tokens = c.get('services').tokens.list(user.id);
    c.status(422);
    return c.render(
      <TokensPage
        tokens={tokens}
        csrfToken={c.get('csrfToken')}
        error={validationErrors(parsed.error).name ?? 'Check the token name.'}
      />,
      { title: 'API tokens' },
    );
  }
  const { raw } = c.get('services').tokens.create(user.id, parsed.data);
  const tokens = c.get('services').tokens.list(user.id);
  return c.render(<TokensPage tokens={tokens} csrfToken={c.get('csrfToken')} newToken={raw} />, {
    title: 'API tokens',
  });
});

router.post('/tokens/:id/revoke', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) {
    return renderError(c, 403, 'The form expired or was tampered with. Reload and try again.');
  }
  try {
    c.get('services').tokens.revoke(user.id, Number(c.req.param('id')));
  } catch (error) {
    if (error instanceof NotFound) return renderError(c, 404, error.message);
    throw error;
  }
  return c.redirect('/tokens', 303);
});

export { router as webRoutes };
