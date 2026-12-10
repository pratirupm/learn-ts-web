import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, signupAndLogin, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.cleanup();
});

test('unknown pages, static files, and API routes are 404s', async () => {
  const page = await context.client.get('/missing');
  expect(page.status).toBe(404);
  expect(await page.text()).toContain('That page does not exist.');

  const asset = await context.client.get('/static/missing.css');
  expect(asset.status).toBe(404);

  const api = await context.client.get('/api/missing');
  expect(api.status).toBe(404);
  expect(await api.json()).toEqual({
    error: { code: 'not_found', message: 'That API route does not exist.' },
  });
});

test('the root redirects to login for an anonymous visitor and tasks after login', async () => {
  const anonymous = await context.client.get('/');
  expect(anonymous.status).toBe(303);
  expect(anonymous.headers.get('location')).toBe('/login');
  await signupAndLogin(context);
  const loggedIn = await context.client.get('/');
  expect(loggedIn.status).toBe(303);
  expect(loggedIn.headers.get('location')).toBe('/tasks');
});

test('invalid signup and login input render 422 and 401', async () => {
  const signupToken = await context.client.csrf('/signup');
  const signup = await context.client.postForm('/signup', {
    email: 'not-an-email',
    password: 'short',
    csrf_token: signupToken,
  });
  expect(signup.status).toBe(422);
  expect(await signup.text()).toContain('Enter a valid email address.');

  const loginToken = await context.client.csrf('/login');
  const login = await context.client.postForm('/login', {
    email: 'not-an-email',
    password: 'x',
    csrf_token: loginToken,
  });
  expect(login.status).toBe(401);
});

test('rate limits answer 429', async () => {
  for (let i = 0; i < 5; i++) {
    expect(context.services.rateLimiter.allow('login:local', 5, 60)).toBe(true);
  }
  const token = await context.client.csrf('/login');
  const response = await context.client.postForm('/login', {
    email: 'ada@example.com',
    password: 'correct horse battery staple',
    csrf_token: token,
  });
  expect(response.status).toBe(429);
  expect(await response.text()).toContain('Too many login attempts');
});

test('an unknown task and an invalid token form are handled', async () => {
  await signupAndLogin(context);
  const taskToken = await context.client.csrf('/tasks');
  const missing = await context.client.postForm('/tasks/999/toggle', {
    csrf_token: taskToken,
  });
  expect(missing.status).toBe(404);

  const token = await context.client.csrf('/tokens');
  const invalid = await context.client.postForm('/tokens', {
    name: '',
    csrf_token: token,
  });
  expect(invalid.status).toBe(422);
  expect(await invalid.text()).toContain('Name the token.');
});

test('an invalid or expired reset link is a 400', async () => {
  const response = await context.client.get('/reset-password/nope');
  expect(response.status).toBe(400);
  expect(await response.text()).toContain('invalid or has expired');
});

test('a reset post with a bad password is a 422', async () => {
  await signupAndLogin(context);
  const forgotToken = await context.client.csrf('/forgot-password');
  await context.client.postForm('/forgot-password', {
    email: 'ada@example.com',
    csrf_token: forgotToken,
  });
  const raw = context.mailer.lastFor('ada@example.com')!.text.match(/reset-password\/(\S+)/)![1]!;
  const page = await context.client.get(`/reset-password/${raw}`);
  const csrf = /name="csrf_token" value="([^"]+)"/.exec(await page.text())![1]!;
  const response = await context.client.postForm(`/reset-password/${raw}`, {
    password: 'short',
    csrf_token: csrf,
  });
  expect(response.status).toBe(422);
  expect(await response.text()).toContain('Use at least 12 characters.');
});
