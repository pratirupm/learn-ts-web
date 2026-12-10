import { afterEach, beforeEach, expect, test } from 'bun:test';
import { InvalidInput, NotFound } from '../src/domain/errors';
import { createTestContext, type TestContext } from './helpers';

let context: TestContext;
let userId: number;

beforeEach(async () => {
  context = await createTestContext();
  const user = await context.services.auth.signup(
    'ada@example.com',
    'correct horse battery staple',
  );
  userId = user.id;
});

afterEach(async () => {
  await context.cleanup();
});

test('create trims the title and category and stores defaults', () => {
  const task = context.services.tasks.create(userId, {
    title: '  Buy milk  ',
    category: ' errand ',
  });
  expect(task.title).toBe('Buy milk');
  expect(task.category).toBe('errand');
  expect(task.done).toBe(false);
  expect(context.services.tasks.list(userId).map((item) => item.id)).toEqual([task.id]);
  expect(context.services.tasks.counts(userId)).toEqual({ all: 1, active: 1, done: 0 });
});

test('empty titles are rejected', () => {
  expect(() => context.services.tasks.create(userId, { title: '   ', category: '' })).toThrow(
    InvalidInput,
  );
});

test('get, update, toggle, and delete stay scoped to the owner', async () => {
  const task = context.services.tasks.create(userId, { title: 'Buy milk', category: 'errand' });
  const other = await context.services.auth.signup(
    'grace@example.com',
    'correct horse battery staple',
  );

  expect(() => context.services.tasks.get(other.id, task.id)).toThrow(NotFound);
  const updated = context.services.tasks.update(userId, task.id, {
    title: 'Buy oat milk',
    category: 'shop',
  });
  expect(updated.title).toBe('Buy oat milk');
  expect(updated.category).toBe('shop');
  expect(context.services.tasks.toggle(userId, task.id).done).toBe(true);
  expect(context.services.tasks.toggle(userId, task.id).done).toBe(false);
  expect(context.services.tasks.counts(userId)).toEqual({ all: 1, active: 1, done: 0 });

  context.services.tasks.remove(userId, task.id);
  expect(context.services.tasks.list(userId)).toEqual([]);
  expect(() => context.services.tasks.remove(userId, task.id)).toThrow(NotFound);
});
