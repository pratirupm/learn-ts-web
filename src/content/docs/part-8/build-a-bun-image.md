---
title: Build a Bun image
description: Use a multi-stage Containerfile, a non-root user, and a healthcheck.
---

The image contains the app, its production packages, the built CSS, and the
migrations. It does not contain the source checkout, a development shell, or the
test tools. Two stages keep the runtime small.

## New words

| Word | Meaning |
| --- | --- |
| image | a read-only filesystem and metadata used to start a container |
| container | one running instance of an image |
| multi-stage build | use one image to build and a smaller image to run |
| non-root | the process runs as an unprivileged user |
| healthcheck | a command the runtime can poll |

## The Containerfile

The builder installs every dependency and runs the CSS build. The runtime copies
only the production install, the app source, the components, and the migrations.

<!-- verify: deploy/Containerfile -->
```dockerfile title="deploy/Containerfile"
# syntax=docker/dockerfile:1
FROM docker.io/oven/bun:1.4.5-slim AS builder

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY src ./src
COPY components ./components
COPY styles ./styles
RUN bun run css:build

FROM docker.io/oven/bun:1.4.5-slim AS runtime

WORKDIR /app
ENV APP_ENV=production \
    PORT=8000 \
    DATABASE_PATH=/data/todos.db \
    LOG_FORMAT=json \
    SECURE_COOKIES=true \
    TRUST_PROXY=true

COPY package.json bun.lock tsconfig.json ./
RUN bun install --frozen-lockfile --production

COPY --from=builder /app/src ./src
COPY --from=builder /app/components ./components
COPY drizzle ./drizzle

RUN mkdir -p /data && chown -R bun:bun /app /data
USER bun
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["bun", "-e", "const r = await fetch('http://127.0.0.1:8000/health'); if (!r.ok) process.exit(1)"]

CMD ["bun", "src/main.ts"]
```

The runtime uses the `bun` user. The `/data` directory is owned by that user, so
the SQLite volume is writable without root. The healthcheck calls `/health` with
Bun itself; the slim image does not need curl.

## Build it

```console
$ bun run app:image
$ podman images localhost/todo-web
```

The exact image id and size differ by machine. The build needs network access the
first time it pulls the Bun base image.

## Check it

```console
$ bun run app:container-check
container health: ok
```

The check builds the image, creates a volume, runs the migration, starts the
container, and polls `/health`. It removes the container and volume after the
check. A failure prints the container logs.

## Why multi-stage?

The builder needs Tailwind and TypeScript. The runtime does not. Copying the
whole `node_modules` would include test tools and a larger attack surface. The
production install keeps only the packages the server imports at runtime.

The image does not include the tests or the deploy scripts. The migrations are
included because the one-off deploy container runs them from the same image.

## If something went wrong

**`Cannot find module 'react/jsx-dev-runtime'`**: the runtime image is missing
`tsconfig.json`, so Bun does not know to use Hono JSX. Copy the config file.

**The app cannot write `/data/todos.db`**: the volume is owned by another user.
Create the directory in the image and run as the same user, or fix the host
permissions.

## Save this step

```console
$ git add deploy/Containerfile
$ git commit -m "Build a production Bun image"
```

Next, run the app and Caddy together.

Next: [compose the stack](/learn-ts-web/part-8/compose-the-stack/).
