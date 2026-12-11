import { expect, test } from 'bun:test';
import { summarize, titles } from '../src/collections';

test('counts all, active, and done tasks', () => {
  const tasks = [
    { title: 'Buy milk', done: false },
    { title: 'Send invoice', done: true },
    { title: 'Read', done: false },
  ];
  expect(summarize(tasks)).toEqual({ all: 3, active: 2, done: 1 });
});

test('maps tasks to titles without changing order', () => {
  expect(titles([{ title: 'B', done: false }, { title: 'A', done: true }])).toEqual(['B', 'A']);
});
