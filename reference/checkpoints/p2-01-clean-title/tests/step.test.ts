import { expect, test } from 'bun:test';
import { cleanTitle } from './checkpoint';

test('the title is trimmed', () => {
  expect(cleanTitle('  Buy milk  ')).toBe('Buy milk');
});

test('an empty title is rejected', () => {
  expect(() => cleanTitle('   ')).toThrow('Task cannot be empty.');
});
