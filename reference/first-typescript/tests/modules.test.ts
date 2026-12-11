import { expect, test } from 'bun:test';
import { APP_NAME, makeTask } from '../src/modules';

test('a module exports a value and a function', () => {
  expect(APP_NAME).toBe('first-typescript');
  expect(makeTask('Buy milk')).toEqual({ title: 'Buy milk' });
});
