---
title: Compose the stack
description: Run the app and Caddy with a volume, an env file, and a healthcheck.
---

One container is useful. Two containers are a deployment: the app listens on an
internal port, Caddy terminates HTTPS, and a named volume keeps SQLite. Compose
keeps the wiring in one file.

## New words

| Word | Meaning |
| --- | --- |
| Compose | a tool that starts several containers from one file |
| service | one container definition in Compose |
| named volume | storage managed by the container runtime |
| reverse proxy | a server that forwards requests to the app |
| env file | a file of environment variables |

## The file

<!-- verify: deploy/compose.yaml -->
```yaml title="deploy/compose.yaml"
name: todo-web

services:
  app:
    image: ${TODO_IMAGE:-localhost/todo-web:latest}
    build:
      context: ..
      dockerfile: deploy/Containerfile
    env_file: .env
    volumes:
      - todo-data:/data
    restart: unless-stopped
    expose:
      - "8000"
    healthcheck:
      test:
        [
          "CMD",
          "bun",
          "-e",
          "const r = await fetch('http://127.0.0.1:8000/health'); if (!r.ok) process.exit(1)",
        ]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

  caddy:
    image: docker.io/library/caddy:2
    depends_on:
      - app
    ports:
      - "${HTTP_PORT:-8080}:80"
      - "${HTTPS_PORT:-8443}:443"
    environment:
      DOMAIN: ${DOMAIN:-localhost}
    volumes:
      - ${CADDYFILE:-./Caddyfile}:/etc/caddy/Caddyfile:ro,Z
      - caddy-data:/data
      - caddy-config:/config
    restart: unless-stopped

volumes:
  todo-data:
  caddy-data:
  caddy-config:
```

The app is not published on the host; Caddy reaches it over the Compose network.
The `env_file` gives both services the same settings, and the SQLite volume is
the one piece that must survive a container replacement.

## Caddy

The production Caddyfile proxies to `app:8000`, adds HSTS and the frame headers,
and redacts reset paths from the access log. The local file uses Caddy's internal
TLS for a check on a machine without a public domain.

## Check the stack

```console
$ bun run app:compose-check
compose health: ok
caddy reset log: redacted
```

The check writes a temporary `.env`, starts the stack on high ports, runs the
migration inside the app container, polls the HTTPS health route, and inspects
the Caddy log. It then removes the containers and volumes.

## Why a healthcheck?

`depends_on` starts containers in order, but it does not wait for the app to be
ready. A healthcheck lets the runtime and the deploy script ask whether the
process answers. The check uses a short timeout so a broken start is visible.

## If something went wrong

**Caddy returns `502`**: the app is not healthy or the service name is wrong.
Check `podman-compose logs app` and the health status.

**The volume is empty on the next start**: the volume name differs between
Compose projects, or the `down -v` flag removed it. Check the project name.

## Save this step

```console
$ git add deploy/compose.yaml deploy/Caddyfile
$ git commit -m "Compose the app with Caddy"
```

Next, make the checks run on every push.

Next: [check every push](/learn-ts-web/part-8/check-every-push/).
