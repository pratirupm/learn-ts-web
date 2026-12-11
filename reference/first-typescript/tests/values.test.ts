import { expect, test } from 'bun:test';
import { cleanTitle, formatPrice } from '../src/values';

test('formats cents with two decimals', () => {
  expect(formatPrice(1234)).toBe('$12.34');
});

test('changes the currency symbol', () => {
  expect(formatPrice(500, 'EUR ')).toBe('EUR 5.00');
});

test('trims a title and rejects an empty one', () => {
  expect(cleanTitle('  Buy milk  ')).toBe('Buy milk');
  expect(() => cleanTitle('   ')).toThrow('Task cannot be empty.');
});
