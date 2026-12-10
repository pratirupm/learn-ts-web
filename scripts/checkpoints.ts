#!/usr/bin/env bun
/**
 * Run each behavior snapshot against the previous snapshot and itself.
 *
 * A snapshot has `src/checkpoint.ts` and `tests/step.test.ts`. The test imports
 * `./checkpoint`. The runner copies the candidate checkpoint and the test into
 * a temp directory, so the same test can run against either state.
 */
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const checkpointsDir = join(root, 'reference/checkpoints');

async function snapshots(): Promise<string[]> {
  const entries = await readdir(checkpointsDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('p'))
    .map((entry) => entry.name)
    .sort();
}

async function run(snapshot: string, testSource: string): Promise<number> {
  const dir = await mkdtemp(join(tmpdir(), 'checkpoint-'));
  try {
    await cp(join(checkpointsDir, snapshot, 'src/checkpoint.ts'), join(dir, 'checkpoint.ts'));
    await writeFile(join(dir, 'step.test.ts'), testSource);
    const proc = Bun.spawn({
      cmd: [process.execPath, 'test', 'step.test.ts'],
      cwd: dir,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    await proc.exited;
    return proc.exitCode ?? 1;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const names = await snapshots();
let failures = 0;
let checked = 0;

for (let index = 0; index < names.length; index++) {
  const name = names[index] as string;
  const testPath = join(checkpointsDir, name, 'tests/step.test.ts');
  let testSource: string;
  try {
    testSource = await readFile(testPath, 'utf8');
  } catch {
    continue;
  }
  const previous = names[index - 1];
  if (!previous) {
    console.error(`FAIL ${name}: no previous snapshot`);
    failures += 1;
    continue;
  }
  checked += 1;
  const before = await run(previous, testSource);
  const after = await run(name, testSource);
  if (before === 0) {
    console.error(`FAIL ${name}: test passed on previous snapshot ${previous}`);
    failures += 1;
  } else if (after !== 0) {
    console.error(`FAIL ${name}: test did not pass on its own snapshot`);
    failures += 1;
  } else {
    console.log(`ok   ${name}: fails on ${previous}, passes on itself`);
  }
}

console.log(`\n${checked} behavior snapshot(s), ${failures} failure(s).`);
process.exit(failures > 0 ? 1 : 0);
