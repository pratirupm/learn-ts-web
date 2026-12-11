import { expect, test } from 'bun:test';
import { summarize } from './checkpoint';

test('the counts separate active and done tasks', () => {
  expect(summarize([{ done: false }, { done: true }, { done: false }])).toEqual({
    all: 3,
    active: 2,
    done: 1,
  });
});
