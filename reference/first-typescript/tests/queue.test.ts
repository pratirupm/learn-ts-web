import { expect, test } from 'bun:test';
import { TaskQueue } from '../src/queue';

test('a queue hands work back in the order it arrived', () => {
  const queue = new TaskQueue<string>();
  queue.push('first');
  queue.push('second');
  expect(queue.size).toBe(2);
  expect(queue.shift()).toBe('first');
  expect(queue.shift()).toBe('second');
  expect(queue.shift()).toBeUndefined();
});
