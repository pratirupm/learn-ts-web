# Verification

The book and the app are checked against pinned versions. The exact patch
versions live in the two lockfiles.

## Toolchain

| Tool | Version |
|---|---|
| Bun | 1.4.5 |
| TypeScript | 6.0.3 |
| Hono | 5.0.1 |
| `@hono/bun` | 1.0.1 |
| Zod | 4.6.7 |
| Drizzle ORM | 0.45.4 |
| Drizzle Kit | 0.31.11 |
| Tailwind CSS / CLI | 4.3.5 |
| Biome | 2.6.10 |
| shadcnui-hono-jsx | 0.1.0 (vendored source) |
| Astro | 7.5.0 |
| Starlight | 0.43.2 |

## Milestone 1 results

```console
$ bun run app:check
41 pass
0 fail
Coverage gate: 91.15% functions, 95.98% lines.
No vulnerabilities found (checked 127 packages, 1 ignored)

$ bun run app:migrate-check
migrations ok: 6 tables, 5 indexes, 1 applied

$ cd reference/todo-web && bun scripts/worker-export-check.ts
worker export ok: 10000 tasks, 752789 JSON bytes, 51184 gzip bytes

$ bun run app:cluster-check
cluster ok: two worker pids, shared SQLite task visible

$ bun run check
3 pages checked: 0 error(s), 0 warning(s).
0 source snapshot(s), 0 problem(s).
0 code block(s) checked: 0 problem(s).
1 behavior snapshot(s), 0 failure(s).
All concept occurrences are introduced by their page (11 pages).
3 pages, 1137 prose words, 0 outside 300–2,000.

$ bun run build
4 page(s) built in 1.28s

$ bun run links
All 64 internal links resolve.
```

## Compatibility notes

- Hono 5.0.1 was released days before this milestone. The vendored
  shadcnui-hono-jsx components were rendered and typechecked against Hono 5:
  `bun test` and `tsc --noEmit` pass. If a later Hono release breaks the
  components, the fallback is Hono 4.13.24 with the same app shape.
- `shadcnui-hono-jsx` is an unofficial, experimental port. The generated
  components are vendored under `reference/todo-web/components/ui/`, pinned in
  the app lockfile, and covered by the MIT notice in the app.
- The audit ignores a moderate esbuild advisory in Drizzle Kit's development
  dependency. See `SECURITY.md`; it is not in the runtime image.
- Starlight prints a warning when `src/content/i18n/` is absent. It does not
  affect the build or the checks.
- The font preload URLs are public assets under the Astro base. Vite prints a
  build-time warning; the files are copied to `dist/learn-ts-web/fonts/` and
  resolve at runtime.
