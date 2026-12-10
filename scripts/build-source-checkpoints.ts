#!/usr/bin/env bun
/**
 * Freeze the app files quoted by each book page into a source snapshot.
 *
 * A page marks a quoted block with:
 *   <!-- verify: src/domain/models.ts -->
 *   ```ts title="src/domain/models.ts"
 *   ```
 *
 * The snapshot is copied from `reference/todo-web/`. The verify script reads
 * the page snapshot, not the final app, so a later edit cannot silently change
 * an earlier page.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = process.cwd();
const docsDir = join(root, 'src/content/docs');
const referenceDir = join(root, 'reference/todo-web');
const sourceDir = join(root, 'reference/checkpoints/source');
const marker = /<!--\s*verify:\s*(.*?)\s*-->/g;

type SourceEntry = { snapshot: string; checkpoint: string | null };
type SourceMap = Record<string, SourceEntry>;

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (/\.(?:md|mdx)$/.test(entry.name)) files.push(full);
  }
  return files.sort();
}

function pageKey(path: string): string {
  return relative(docsDir, path).replace(/\.(?:md|mdx)$/, '').replaceAll('\\', '/');
}

async function expected(): Promise<{ map: SourceMap; files: Map<string, Map<string, string>> }> {
  const map: SourceMap = {};
  const files = new Map<string, Map<string, string>>();
  for (const page of await walk(docsDir)) {
    const html = await readFile(page, 'utf8');
    const quoted = [...html.matchAll(marker)]
      .map((match) => match[1] ?? '')
      .filter((path) => path && !path.startsWith('repo:'));
    if (quoted.length === 0) continue;
    const key = pageKey(page);
    map[key] = { snapshot: key, checkpoint: null };
    const pageFiles = new Map<string, string>();
    for (const path of quoted) {
      try {
        pageFiles.set(path, await readFile(join(referenceDir, path), 'utf8'));
      } catch {
        throw new Error(`missing reference file for ${key}: ${path}`);
      }
    }
    files.set(key, pageFiles);
  }
  return { map, files };
}

async function build(): Promise<void> {
  const { map, files } = await expected();
  await rm(sourceDir, { recursive: true, force: true });
  await mkdir(sourceDir, { recursive: true });
  await writeFile(
    join(sourceDir, 'README.md'),
    '# Source snapshots\n\nEach directory freezes the app files quoted by one book page. ' +
      '`scripts/verify.ts` reads these files instead of the final reference app. ' +
      'Run `bun run source-checkpoints:build` after changing a quoted file.\n',
  );
  for (const [key, pageFiles] of files) {
    for (const [path, content] of pageFiles) {
      const target = join(sourceDir, key, path);
      await mkdir(join(target, '..'), { recursive: true });
      await writeFile(target, content);
    }
  }
  await writeFile(join(sourceDir, 'map.json'), `${JSON.stringify(map, null, 2)}\n`);
  console.log(`built ${files.size} source snapshot(s)`);
}

async function check(): Promise<number> {
  const { map, files } = await expected();
  let problems = 0;
  try {
    const actual = JSON.parse(await readFile(join(sourceDir, 'map.json'), 'utf8')) as SourceMap;
    if (JSON.stringify(actual) !== JSON.stringify(map)) {
      console.error('source snapshot map is stale; run bun run source-checkpoints:build');
      problems += 1;
    }
  } catch {
    console.error('missing reference/checkpoints/source/map.json');
    return 1;
  }
  for (const [key, pageFiles] of files) {
    for (const [path, content] of pageFiles) {
      try {
        const actual = await readFile(join(sourceDir, key, path), 'utf8');
        if (actual !== content) {
          console.error(`stale source snapshot: reference/checkpoints/source/${key}/${path}`);
          problems += 1;
        }
      } catch {
        console.error(`missing source snapshot: reference/checkpoints/source/${key}/${path}`);
        problems += 1;
      }
    }
  }
  console.log(`${files.size} source snapshot(s), ${problems} problem(s).`);
  return problems > 0 ? 1 : 0;
}

if (process.argv.includes('--check')) {
  process.exit(await check());
}
await build();
