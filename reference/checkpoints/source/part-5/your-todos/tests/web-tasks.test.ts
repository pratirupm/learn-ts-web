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

test('edit and delete pages update and confirm the task', async () => {
  await signupAndLogin(context);
  const createToken = await context.client.csrf('/tasks');
  await context.client.postForm('/tasks', {
    title: 'Buy milk',
    category: 'errand',
    csrf_token: createToken,
  });
  const taskId = (context.db.sqlite.query('select id from tasks').get() as { id: number }).id;

  const editPage = await context.client.get(`/tasks/${taskId}/edit`);
  expect(editPage.status).toBe(200);
  const editHtml = await editPage.text();
  expect(editHtml).toContain('Edit task');
  expect(editHtml).toContain('Buy milk');

  const editToken = /name="csrf_token" value="([^"]+)"/.exec(editHtml)?.[1] as string;
  const updated = await context.client.postForm(`/tasks/${taskId}`, {
    title: 'Buy oat milk',
    category: 'shop',
    csrf_token: editToken,
  });
  expect(updated.status).toBe(303);
  const list = await (await context.client.get('/tasks')).text();
  expect(list).toContain('Buy oat milk');
  expect(list).toContain('shop');

  const invalidToken = await context.client.csrf(`/tasks/${taskId}/edit`);
  const invalid = await context.client.postForm(`/tasks/${taskId}`, {
    title: '   ',
    category: 'shop',
    csrf_token: invalidToken,
  });
  expect(invalid.status).toBe(422);
  expect(await invalid.text()).toContain('Task cannot be empty.');

  const deletePage = await context.client.get(`/tasks/${taskId}/delete`);
  expect(deletePage.status).toBe(200);
  const deleteHtml = await deletePage.text();
  expect(deleteHtml).toContain('Delete task');
  expect(deleteHtml).toContain('Buy oat milk');
  const deleteToken = /name="csrf_token" value="([^"]+)"/.exec(deleteHtml)?.[1] as string;
  const deleted = await context.client.postForm(`/tasks/${taskId}/delete`, {
    csrf_token: deleteToken,
  });
  expect(deleted.status).toBe(303);
  expect(await (await context.client.get('/tasks')).text()).not.toContain('Buy oat milk');
});

test('another user cannot open or change a task page', async () => {
  await signupAndLogin(context, 'ada@example.com', 'correct horse battery staple');
  const token = await context.client.csrf('/tasks');
  await context.client.postForm('/tasks', { title: 'Ada task', csrf_token: token });
  const taskId = (context.db.sqlite.query('select id from tasks').get() as { id: number }).id;

  const other = await createTestContext();
  try {
    await signupAndLogin(other, 'grace@example.com', 'correct horse battery staple');
    expect((await other.client.get(`/tasks/${taskId}/edit`)).status).toBe(404);
    expect((await other.client.get(`/tasks/${taskId}/delete`)).status).toBe(404);
    const otherToken = await other.client.csrf('/tasks');
    expect(
      (
        await other.client.postForm(`/tasks/${taskId}`, {
          title: 'Stolen',
          csrf_token: otherToken,
        })
      ).status,
    ).toBe(404);
  } finally {
    await other.cleanup();
  }
});
