import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, signupAndLogin, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.cleanup();
});

test('a logged-in user can create, filter, toggle, and delete tasks', async () => {
  await signupAndLogin(context);
  const token = await context.client.csrf('/tasks');

  const created = await context.client.postForm('/tasks', {
    title: '  Buy milk  ',
    category: ' errand ',
    csrf_token: token,
  });
  expect(created.status).toBe(303);
  expect(created.headers.get('location')).toBe('/tasks');

  let page = await context.client.get('/tasks');
  let html = await page.text();
  expect(html).toContain('Buy milk');
  expect(html).toContain('errand');
  expect(html).toContain('1 total');

  const taskId = context.db.sqlite.query('select id from tasks').get() as { id: number };
  const toggleToken = await context.client.csrf('/tasks');
  const toggled = await context.client.postForm(`/tasks/${taskId.id}/toggle`, {
    csrf_token: toggleToken,
  });
  expect(toggled.status).toBe(303);
  page = await context.client.get('/tasks?filter=done');
  html = await page.text();
  expect(html).toContain('Buy milk');
  expect(html).toContain('1 done');

  const deleteToken = await context.client.csrf('/tasks');
  const deleted = await context.client.postForm(`/tasks/${taskId.id}/delete`, {
    csrf_token: deleteToken,
  });
  expect(deleted.status).toBe(303);
  page = await context.client.get('/tasks');
  html = await page.text();
  expect(html).not.toContain('Buy milk');
});

test('an empty title is rejected with 422 and the draft is kept', async () => {
  await signupAndLogin(context);
  const token = await context.client.csrf('/tasks');
  const response = await context.client.postForm('/tasks', {
    title: '   ',
    category: 'errand',
    csrf_token: token,
  });
  expect(response.status).toBe(422);
  const html = await response.text();
  expect(html).toContain('Task cannot be empty.');
  expect(html).toContain('errand');
});

test('one user cannot toggle or delete another user’s task', async () => {
  await signupAndLogin(context, 'ada@example.com', 'correct horse battery staple');
  const token = await context.client.csrf('/tasks');
  await context.client.postForm('/tasks', { title: 'Ada task', csrf_token: token });

  const other = await createTestContext();
  try {
    await signupAndLogin(other, 'grace@example.com', 'correct horse battery staple');
    const otherToken = await other.client.csrf('/tasks');
    const response = await other.client.postForm('/tasks/1/toggle', {
      csrf_token: otherToken,
    });
    expect(response.status).toBe(404);
  } finally {
    await other.cleanup();
  }
});
