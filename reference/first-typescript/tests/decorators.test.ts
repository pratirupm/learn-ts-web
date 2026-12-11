import { expect, test } from 'bun:test';
import { Counter, TempValue } from '../src/decorators';

test('a standard method decorator preserves the method', () => {
  const counter = new Counter();
  expect(counter.increment()).toBe(1);
  expect(counter.increment()).toBe(2);
});

test('using disposes a resource at the end of the block', () => {
  let resource: TempValue;
  {
    using value = new TempValue();
    resource = value;
    expect(value.value).toBe('open');
  }
  expect(resource.value).toBeNull();
});
