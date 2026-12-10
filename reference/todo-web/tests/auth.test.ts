import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, signupAndLogin, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.cleanup();
});

test('signup, login, and protected page', async () => {
  const signup = await context.client.signup('ada@example.com', 'correct horse battery staple');
  expect(signup.status).toBe(303);
  expect(signup.headers.get('location')).toBe('/login?notice=created');

  const login = await context.client.login('ada@example.com', 'correct horse battery staple');
  expect(login.status).toBe(303);
  expect(login.headers.get('location')).toBe('/tasks');
  expect(context.client.cookies.get('session')).toBeTruthy();

  const tasks = await context.client.get('/tasks');
  expect(tasks.status).toBe(200);
  expect(await tasks.text()).toContain('Your tasks');
});

test('login rejects a bad password and sets no session', async () => {
  await signupAndLogin(context);
  context.client.cookies.delete('session');
  const login = await context.client.login('ada@example.com', 'not the right password');
  expect(login.status).toBe(401);
  expect(await login.text()).toContain('Email or password is incorrect.');
  expect(context.client.cookies.get('session')).toBeUndefined();
});

test('logout deletes the session', async () => {
  await signupAndLogin(context);
  const token = await context.client.csrf('/tasks');
  const logout = await context.client.postForm('/logout', { csrf_token: token });
  expect(logout.status).toBe(303);
  expect(context.client.cookies.get('session')).toBeUndefined();
  const tasks = await context.client.get('/tasks');
  expect(tasks.status).toBe(303);
  expect(tasks.headers.get('location')).toContain('/login');
});

test('duplicate signup is rejected', async () => {
  await context.client.signup('ada@example.com', 'correct horse battery staple');
  const second = await context.client.signup('ada@example.com', 'correct horse battery staple');
  expect(second.status).toBe(409);
  expect(await second.text()).toContain('already exists');
});

test('password reset changes the password and consumes the link', async () => {
  await signupAndLogin(context);
  const forgotToken = await context.client.csrf('/forgot-password');
  const forgot = await context.client.postForm('/forgot-password', {
    email: 'ada@example.com',
    csrf_token: forgotToken,
  });
  expect(forgot.status).toBe(200);
  const mail = context.mailer.lastFor('ada@example.com');
  expect(mail).toBeTruthy();
  const raw = mail?.text.match(/reset-password\/(\S+)/)?.[1];
  expect(raw).toBeTruthy();

  const resetPage = await context.client.get(`/reset-password/${raw}`);
  expect(resetPage.status).toBe(200);
  const resetToken = /name="csrf_token" value="([^"]+)"/.exec(await resetPage.text())?.[1];
  expect(resetToken).toBeTruthy();

  const reset = await context.client.postForm(`/reset-password/${raw}`, {
    password: 'a new correct battery staple',
    csrf_token: resetToken as string,
  });
  expect(reset.status).toBe(303);
  expect(reset.headers.get('location')).toBe('/login?notice=reset');

  const reused = await context.client.get(`/reset-password/${raw}`);
  expect(reused.status).toBe(400);

  const oldLogin = await context.client.login('ada@example.com', 'correct horse battery staple');
  expect(oldLogin.status).toBe(401);
  const newLogin = await context.client.login('ada@example.com', 'a new correct battery staple');
  expect(newLogin.status).toBe(303);
});
