import { expect, test } from 'bun:test';
import { loadTitles } from '../src/async';

test('loads several titles at the same time', async () => {
  const titles = await loadTitles(async (id) => `Task ${id}`, [1, 2, 3]);
  expect(titles).toEqual(['Task 1', 'Task 2', 'Task 3']);
});
