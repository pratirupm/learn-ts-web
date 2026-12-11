---
title: Check every push
description: Run the types, tests, coverage, audit, migrations, and concurrency checks in CI.
---

A check that only runs on one laptop is a habit. A check that runs on every push
is a gate. The app's CI installs the locked dependencies, runs the type checker,
the tests, the coverage gate, the audit, and the migration and concurrency
checks.

## New words

| Word | Meaning |
| --- | --- |
| CI | continuous integration, the checks that run on a shared machine |
| workflow | one automated job in GitHub Actions |
| lockfile install | install the exact versions from the lockfile |
| coverage gate | fail the build when coverage is below a threshold |
| artifact | a file a workflow keeps or publishes |

## The workflow

<!-- verify: deploy/github/app-checks.yml -->
```yaml title="deploy/github/app-checks.yml"
name: App checks

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: 1.4.5
      - run: bun install --frozen-lockfile
      - run: bun run typecheck
      - run: bun run lint
      - run: bun run css:build
      - run: bun run coverage
      - run: bun run audit
      - run: bun scripts/migrate-check.ts
      - run: bun scripts/worker-export-check.ts
      - run: bun scripts/cluster-check.ts
```

The steps are the same commands a reader runs locally. A failed type check stops
the workflow before the tests; a failed coverage gate stops it before the audit.
The cluster check runs on Ubuntu, where `reusePort` works.

## The check command

`bun run app:check` wraps the local version: install, typecheck, lint, CSS build,
coverage, audit. The CI adds the migration, worker, and cluster checks.

```console
$ bun run app:check
47 pass
0 fail
Coverage gate: 92.07% functions, 96.7% lines.
No vulnerabilities found (checked 135 packages, 1 ignored)
```

The audit exception is a documented development-only esbuild advisory in
Drizzle Kit. It is not in the runtime image.

## What the gate catches

- A type error in a route that the tests never exercise.
- A test that drops coverage below 90%.
- A dependency advisory.
- A migration that only works on an empty database.
- A worker path that cannot start, or a second process that cannot share SQLite.

A gate is not a proof of correctness. It is a repeatable floor.

## If something went wrong

**CI installs different packages**: `bun install` without the lockfile flag.
Use `--frozen-lockfile`.

**The cluster check passes locally and fails in CI**: macOS ignores `reusePort`.
The CI job runs on Linux; a local Mac cannot reproduce the process split.

## Save this step

```console
$ git add .github/workflows/app-checks.yml
$ git commit -m "Check the app on every push"
```

Next, put the stack on a Linux host.

Next: [deploy to a Linux host](/learn-ts-web/part-8/deploy-to-a-linux-host/).
