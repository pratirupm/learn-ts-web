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
| `@hono/zod-openapi` | 1.6.4 |
| `@hono/swagger-ui` | 0.6.3 |
| `swagger-ui-dist` | 5.36.0 (self-hosted assets) |
| Tailwind CSS / CLI | 4.3.5 |
| Biome | 2.6.10 |
| shadcnui-hono-jsx | 0.1.0 (vendored source) |
| Astro | 7.5.0 |
| Starlight | 0.43.2 |

## Final results

```console
$ bun run primer:check
18 pass
0 fail

$ bun run app:check
47 pass
0 fail
Coverage gate: 92.07% functions, 96.7% lines.
No vulnerabilities found (checked 135 packages, 1 ignored)

$ bun run app:migrate-check
migrations ok: 6 tables, 5 indexes, 7 applied, legacy ownership backfilled

$ cd reference/todo-web && bun scripts/worker-export-check.ts
worker export ok: 10000 tasks, 752789 JSON bytes, 51184 gzip bytes

$ bun run app:cluster-check
cluster ok: two worker pids, shared SQLite task visible

$ bun run app:write-bench
write benchmark: 200 creates, concurrency 20
1 process: 2099 req/s (1 worker)
2 processes: 2617 req/s (2 workers)
tasks after both runs: 400

$ bun run app:container-check
container health: ok

$ bun run app:compose-check
compose health: ok
caddy reset log: redacted

$ bun run app:backup-check
backup contains 1 task
restored database contains 1 task

$ bun run check
68 pages checked: 0 error(s), 0 warning(s).
32 source snapshot(s), 0 problem(s).
64 code block(s) checked: 0 problem(s).
2 behavior snapshot(s), 0 failure(s).
All concept occurrences are introduced by their page (11 pages).
68 pages, 23018 prose words, 0 outside 300–2,000.

$ bun run build
69 page(s) built in 1.48s

$ bun run links
All 5706 internal links resolve.

$ curl -fsS -o /dev/null -w '%{http_code}\n' https://pratirupm.github.io/learn-ts-web/
200

$ gh run list --workflow=deploy.yml --limit 1
completed success Deploy book main push

$ gh run list --workflow=app-image.yml --limit 1
completed success App image v0.1.2 push
ghcr.io/pratirupm/learn-ts-web:v0.1.2
digest sha256:5c4746c0ed8654f20b559f5e80affca0c25e46a5129a6decf504849b14acf1f9
```

## Compatibility notes

- Hono 5.0.1 was released days before this milestone. The vendored
  shadcnui-hono-jsx components were rendered and typechecked against Hono 5:
  `bun test` and `tsc --noEmit` pass. If a later Hono release breaks the
  components, the fallback is Hono 4.13.24 with the same app shape.
- `shadcnui-hono-jsx` is an unofficial, experimental port. The generated
  components are vendored under `reference/todo-web/components/ui/`, pinned in
  the app lockfile, and covered by the MIT notice in the app.
- Swagger UI is served from local `swagger-ui-dist` assets under
  `src/static/swagger/`. The docs page uses a scoped CSP that allows inline
  style for the UI but still requires local scripts.
- The audit ignores a moderate esbuild advisory in Drizzle Kit's development
  dependency. See `SECURITY.md`; it is not in the runtime image.
- The font preload URLs are public assets under the Astro base. Vite prints a
  build-time warning; the files are copied to `dist/learn-ts-web/fonts/` and
  resolve at runtime.
