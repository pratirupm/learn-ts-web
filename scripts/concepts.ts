#!/usr/bin/env bun
/**
 * Report TypeScript and Bun terms used in prose before the page that introduces them.
 * Every occurrence is checked; code blocks, frontmatter, and navigation lines
 * are not teaching prose.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const docs = join(root, 'src/content/docs');

const order = [
	'part-1/a-program-you-can-run',
	'part-1/values-and-functions',
	'part-1/collections',
	'part-1/classes-and-data',
	'part-1/tests-and-errors',
	'part-1/iterators-and-generators',
	'part-1/async-and-await',
	'part-1/modules-and-packages',
	'part-1/decorators-and-using',
	'part-1/the-bun-toolkit',
	'part-1/workers-processes-queues',
];

type Concept = { name: string; pattern: RegExp; introduced: string };

const concepts: Concept[] = [
	{ name: 'project', pattern: /\bprojects?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'package', pattern: /\bpackages?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'dependency', pattern: /\bdependenc(?:y|ies)\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'test', pattern: /\btests?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'lockfile', pattern: /\blockfiles?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'type annotation', pattern: /\btype annotations?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'inference', pattern: /\binference\b/gi, introduced: 'part-1/values-and-functions' },
	{ name: 'union', pattern: /\bunions?\b/gi, introduced: 'part-1/values-and-functions' },
	{ name: 'interface', pattern: /\binterfaces?\b/gi, introduced: 'part-1/classes-and-data' },
	{ name: 'generic', pattern: /\bgenerics?\b/gi, introduced: 'part-1/classes-and-data' },
	{ name: 'error', pattern: /\berrors?\b/gi, introduced: 'part-1/a-program-you-can-run' },
	{ name: 'iterator', pattern: /\biterators?\b/gi, introduced: 'part-1/iterators-and-generators' },
	{ name: 'generator', pattern: /\bgenerators?\b/gi, introduced: 'part-1/iterators-and-generators' },
	{ name: 'promise', pattern: /\bpromises?\b/gi, introduced: 'part-1/async-and-await' },
	{ name: 'async', pattern: /\basync\b/gi, introduced: 'part-1/async-and-await' },
	{ name: 'module', pattern: /\bmodules?\b/gi, introduced: 'part-1/a-program-you-can-run' },
];

const sources = new Map<string, string[]>();
for (const slug of order) {
	try {
		sources.set(slug, (await readFile(join(docs, `${slug}.md`), 'utf8')).split(/\r?\n/));
	} catch {
		// A missing page is reported by the build and the link checker.
	}
}

const findings: string[] = [];

for (const [fileIndex, slug] of order.entries()) {
	const lines = sources.get(slug);
	if (!lines) continue;

	let inFrontmatter = false;
	let frontmatterDone = false;
	let inFence = false;

	for (const [lineIndex, line] of lines.entries()) {
		if (!frontmatterDone && lineIndex === 0 && line.trim() === '---') {
			inFrontmatter = true;
			continue;
		}
		if (inFrontmatter) {
			if (line.trim() === '---') {
				inFrontmatter = false;
				frontmatterDone = true;
			}
			continue;
		}
		if (!frontmatterDone) frontmatterDone = true;

		if (/^\s*(?:```|~~~)/.test(line)) {
			inFence = !inFence;
			continue;
		}
		if (inFence) continue;
		if (/^\s*Next[,:]/.test(line)) continue;
		if (/^\s*<!--/.test(line)) continue;

		for (const concept of concepts) {
			const introIndex = order.indexOf(concept.introduced);
			if (fileIndex >= introIndex) continue;
			concept.pattern.lastIndex = 0;
			for (const match of line.matchAll(concept.pattern)) {
				findings.push(
					`${slug}:${lineIndex + 1}  ${concept.name}  used before ${concept.introduced}  (${match[0]})`,
				);
			}
		}
	}
}

if (findings.length > 0) {
	for (const finding of findings) console.error(finding);
	console.error(`\n${findings.length} concept-order problem(s).`);
	process.exit(1);
}

console.log(`All concept occurrences are introduced by their page (${order.length} pages).`);
