import { expect, test } from 'bun:test';
import { greet } from '../src/hello';

test('greets a person by name', () => {
  expect(greet('Ada')).toBe('Hello, Ada!');
});
