import { expect, test } from 'bun:test';
import { take, taskTitles } from '../src/iterators';

test('a generator yields one title at a time', () => {
  expect([...taskTitles([{ title: 'A', done: false }, { title: 'B', done: true }])]).toEqual(['A', 'B']);
});

test('take stops after the requested count', () => {
  expect(take([1, 2, 3, 4], 2)).toEqual([1, 2]);
});
