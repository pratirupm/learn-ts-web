import { expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashText, matches, writeAndRead } from '../src/toolkit';

test('Bun.file reads what Bun.write wrote', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'first-ts-'));
  try {
    const path = join(dir, 'note.txt');
    expect(await writeAndRead(path, 'hello')).toBe('hello');
    await writeFile(join(dir, 'other.txt'), 'other');
    expect(matches('*.txt', dir)).toEqual(['note.txt', 'other.txt']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('Bun.CryptoHasher hashes text', async () => {
  expect(await hashText('hello')).toBe(
    '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
  );
});
