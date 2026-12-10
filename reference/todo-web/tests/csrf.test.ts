import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, signupAndLogin, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.cleanup();
});

test('a form post without a CSRF token is rejected', async () => {
  const response = await context.client.postForm('/signup', {
    email: 'ada@example.com',
    password: 'correct horse battery staple',
  });
  expect(response.status).toBe(403);
  expect(await response.text()).toContain('expired or was tampered');
});

test('a tampered CSRF token is rejected', async () => {
  const token = await context.client.csrf('/signup');
  const response = await context.client.postForm('/signup', {
    email: 'ada@example.com',
    password: 'correct horse battery staple',
    csrf_token: `${token}x`,
  });
  expect(response.status).toBe(403);
});

test('a valid CSRF token allows the form', async () => {
  const response = await context.client.signup('ada@example.com', 'correct horse battery staple');
  expect(response.status).toBe(303);
});

test('task forms require a CSRF token', async () => {
  await signupAndLogin(context);
  const response = await context.client.postForm('/tasks', { title: 'No token' });
  expect(response.status).toBe(403);
});
