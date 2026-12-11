// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import consoleGrammar from './src/shiki/console-grammar.mjs';

const base = '/learn-ts-web';

// https://astro.build/config
export default defineConfig({
	devToolbar: { enabled: false },
	site: 'https://pratirupm.github.io',
	base,
	markdown: {
		shikiConfig: {
			langs: [consoleGrammar],
			langAlias: {
				console: 'book-console',
			},
		},
	},
	integrations: [
		starlight({
			title: 'Bun + TypeScript Web with Tests',
			description: 'Build a server-rendered todo app with Bun, Hono, Drizzle, and SQLite, one failing test at a time.',
			customCss: ['./src/styles/fonts.css', './src/styles/custom.css'],
			head: [
				{
					tag: 'script',
					attrs: { src: `${base}/console-colors.js`, defer: true },
				},
				{
					tag: 'script',
					attrs: { src: `${base}/a11y.js`, defer: true },
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image',
						content: `https://pratirupm.github.io${base}/og.png`,
					},
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:alt',
						content: 'Bun + TypeScript Web with Tests: a terminal-native todo app book',
					},
				},
				{
					tag: 'meta',
					attrs: { property: 'og:image:width', content: '1200' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:image:height', content: '630' },
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:card',
						content: 'summary_large_image',
					},
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:image',
						content: `https://pratirupm.github.io${base}/og.png`,
					},
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:image:alt',
						content: 'Bun + TypeScript Web with Tests: a terminal-native todo app book',
					},
				},
				{
					tag: 'link',
					attrs: {
						rel: 'preload',
						href: `${base}/fonts/0xProto-Regular.woff2`,
						as: 'font',
						type: 'font/woff2',
						crossorigin: 'anonymous',
					},
				},
				{
					tag: 'link',
					attrs: {
						rel: 'preload',
						href: `${base}/fonts/0xProto-Bold.woff2`,
						as: 'font',
						type: 'font/woff2',
						crossorigin: 'anonymous',
					},
				},
			],
			lastUpdated: true,
			sidebar: [
				{
					label: 'Start here',
					items: [
						{ label: 'Who this is for', slug: 'start/who-this-is-for' },
						{ label: 'What you will build', slug: 'start/what-you-will-build' },
						{ label: 'How this book works', slug: 'start/how-this-book-works' },
						{ label: 'TypeScript for programmers', slug: 'start/typescript-for-programmers' },
						{ label: 'HTTP, HTML, and SQL', slug: 'start/web-primer' },
						{ label: 'Set up your workbench', slug: 'start/setup' },
						{ label: 'The reference app', slug: 'start/the-reference-app' },
					],
				},
				{
					label: 'Part 1 — First TypeScript',
					items: [
						{ label: 'A program you can run', slug: 'part-1/a-program-you-can-run' },
						{ label: 'Values and functions', slug: 'part-1/values-and-functions' },
						{ label: 'Collections', slug: 'part-1/collections' },
						{ label: 'Classes and data', slug: 'part-1/classes-and-data' },
						{ label: 'Tests and errors', slug: 'part-1/tests-and-errors' },
						{ label: 'Iterators and generators', slug: 'part-1/iterators-and-generators' },
						{ label: 'Async and await', slug: 'part-1/async-and-await' },
						{ label: 'Modules and packages', slug: 'part-1/modules-and-packages' },
						{ label: 'Decorators and using', slug: 'part-1/decorators-and-using' },
						{ label: 'The Bun toolkit', slug: 'part-1/the-bun-toolkit' },
						{ label: 'Workers, processes, and queues', slug: 'part-1/workers-processes-queues' },
					],
				},
				{
					label: 'Part 2 — The app’s core',
					items: [
						{ label: 'The first app test', slug: 'part-2/the-first-app-test' },
						{ label: 'A task is data', slug: 'part-2/a-task-is-data' },
						{ label: 'A store you can test', slug: 'part-2/a-store-you-can-test' },
						{ label: 'The shape of the app', slug: 'part-2/the-shape-of-the-app' },
					],
				},
				{
					label: 'Part 3 — The MPA',
					items: [
						{ label: 'A server that answers', slug: 'part-3/a-server-that-answers' },
						{ label: 'HTML from TypeScript', slug: 'part-3/html-from-typescript' },
						{ label: 'A server-rendered design system', slug: 'part-3/a-server-rendered-design-system' },
						{ label: 'Forms and redirects', slug: 'part-3/forms-and-redirects' },
						{ label: 'Errors become responses', slug: 'part-3/errors-become-responses' },
					],
				},
				{
					label: 'Part 4 — The whole loop',
					items: [
						{ label: 'Read, toggle, delete', slug: 'part-4/read-toggle-delete' },
						{ label: 'Filters and editing', slug: 'part-4/filters-and-editing' },
						{ label: 'From the outside', slug: 'part-4/from-the-outside' },
					],
				},
				{
					label: 'Part 5 — Accounts',
					items: [
						{ label: 'A task belongs to a user', slug: 'part-5/accounts-and-the-schema' },
						{ label: 'Passwords and signup', slug: 'part-5/passwords-and-signup' },
						{ label: 'Sessions and login', slug: 'part-5/sessions-and-login' },
						{ label: 'CSRF and form intent', slug: 'part-5/csrf-and-form-intent' },
						{ label: 'Password reset', slug: 'part-5/password-reset' },
						{ label: 'Your tasks', slug: 'part-5/your-todos' },
					],
				},
				{
					label: 'Part 6 — Security',
					items: [
						{ label: 'API keys and permissions', slug: 'part-6/api-keys-and-permissions' },
						{ label: 'Hardening the browser edge', slug: 'part-6/hardening-the-browser-edge' },
						{ label: 'A security review', slug: 'part-6/a-security-review' },
					],
				},
				{
					label: 'Part 7 — The API',
					items: [
						{ label: 'JSON from the same services', slug: 'part-7/json-from-the-same-services' },
						{ label: 'Writes and status codes', slug: 'part-7/writes-and-status-codes' },
						{ label: 'Two interfaces, one app', slug: 'part-7/two-interfaces-one-app' },
					],
				},
				{
					label: 'Part 8 — Production',
					items: [
						{ label: 'Production logs', slug: 'part-8/production-logs' },
						{ label: 'Migrate the deployed database', slug: 'part-8/migrate-the-deployed-database' },
						{ label: 'Build a Bun image', slug: 'part-8/build-a-bun-image' },
						{ label: 'Compose the stack', slug: 'part-8/compose-the-stack' },
						{ label: 'Check every push', slug: 'part-8/check-every-push' },
						{ label: 'Deploy to a Linux host', slug: 'part-8/deploy-to-a-linux-host' },
						{ label: 'Publish and deploy on every tag', slug: 'part-8/publish-and-deploy-on-every-tag' },
						{ label: 'Back up and restore', slug: 'part-8/back-up-and-restore' },
						{ label: 'Use every core', slug: 'part-8/use-every-core' },
					],
				},
				{
					label: 'Appendix',
					items: [
						{ label: 'Commands', slug: 'appendix/commands' },
						{ label: 'TypeScript syntax', slug: 'appendix/typescript-syntax' },
						{ label: 'Classes, types, and Zod', slug: 'appendix/classes-types-zod' },
						{ label: 'Hono JSX components', slug: 'appendix/hono-jsx-components' },
						{ label: 'Testing and debugging', slug: 'appendix/testing-and-debugging' },
						{ label: 'PostgreSQL', slug: 'appendix/postgresql' },
						{ label: 'Background jobs', slug: 'appendix/background-jobs' },
						{ label: 'HTMX', slug: 'appendix/htmx' },
						{ label: 'Advanced async', slug: 'appendix/advanced-async' },
						{ label: 'Performance and profiling', slug: 'appendix/performance-and-profiling' },
						{ label: 'Logging and operations', slug: 'appendix/logging-and-operations' },
						{ label: 'HTTP status codes', slug: 'appendix/http-status-codes' },
						{ label: 'SQLite, libSQL, and Turso', slug: 'appendix/sqlite-libsql-turso' },
						{ label: 'Better Auth', slug: 'appendix/better-auth' },
						{ label: 'Glossary', slug: 'appendix/glossary' },
						{ label: 'Where next', slug: 'appendix/where-next' },
					],
				},
			],
		}),
	],
});
