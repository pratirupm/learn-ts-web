import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.cleanup();
});

test('health answers ok and sets a request id', async () => {
  const response = await context.client.get('/health');
  expect(response.status).toBe(200);
  expect(await response.text()).toBe('ok');
  expect(response.headers.get('x-request-id')).toBeTruthy();
});

test('the login page renders the server-rendered shadcn UI', async () => {
  const response = await context.client.get('/login');
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('<!DOCTYPE html>');
  expect(html).toContain('Log in');
  expect(html).toContain('/static/app.css');
  expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
});
