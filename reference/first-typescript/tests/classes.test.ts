import { expect, test } from 'bun:test';
import { Task } from '../src/classes';

test('a task can be toggled without losing its data', () => {
  const task = new Task({ id: 1, title: 'Buy milk', done: false });
  expect(task.toggle().done).toBe(true);
  expect(task.toJSON()).toEqual({ id: 1, title: 'Buy milk', done: true });
});
