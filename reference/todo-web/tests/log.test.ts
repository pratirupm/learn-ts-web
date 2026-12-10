import { afterEach, expect, test } from 'bun:test';
import { makeSettings } from '../src/config';
import { createLogger } from '../src/log';

const original = console.log;

afterEach(() => {
  console.log = original;
});

function capture(): string[] {
  const lines: string[] = [];
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(' '));
  };
  return lines;
}

test('text logs respect the level and format', () => {
  const lines = capture();
  const logger = createLogger(makeSettings({ logLevel: 'warn', logFormat: 'text' }));
  logger.debug('debug');
  logger.info('info');
  logger.warn('warn', { a: 1 });
  logger.error('error');
  expect(lines).toEqual(['[warn] warn {"a":1}', '[error] error']);
});

test('json logs include level and fields', () => {
  const lines = capture();
  const logger = createLogger(makeSettings({ logLevel: 'info', logFormat: 'json' }));
  logger.info('hello', { request_id: 'r1' });
  const parsed = JSON.parse(lines[0] as string) as Record<string, unknown>;
  expect(parsed.level).toBe('info');
  expect(parsed.message).toBe('hello');
  expect(parsed.request_id).toBe('r1');
});

test('silent logs write nothing', () => {
  const lines = capture();
  const logger = createLogger(makeSettings({ logLevel: 'silent' }));
  logger.error('hidden');
  expect(lines).toEqual([]);
});
