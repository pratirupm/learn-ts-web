import { expect, test } from 'bun:test';
import { requireTitle, TaskError } from '../src/errors';

test('a bad title throws a named error', () => {
  expect(() => requireTitle(' ')).toThrow(TaskError);
});

test('the error message explains the fix', () => {
  expect(() => requireTitle('')).toThrow('Task cannot be empty.');
});
