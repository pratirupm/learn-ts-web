# Deploy

The app image is one Bun process with one SQLite file. The Compose stack adds
Caddy for HTTPS and a reverse proxy.

## Local image

```console
$ podman build --format docker -f deploy/Containerfile -t localhost/todo-web:test .
$ podman volume create todo-data
$ podman run --rm --volume todo-data:/data \
    --env SECRET_KEY=local-secret-at-least-32-bytes \
    localhost/todo-web:test bun src/db/migrate.ts
$ podman run -d --name todo-web -p 8000:8000 \
    --volume todo-data:/data \
    --env SECRET_KEY=local-secret-at-least-32-bytes \
    localhost/todo-web:test
```

## Compose

Copy `.env.example` to `.env`, set the domain, secret, and image. Then:

```console
$ podman-compose up -d
$ podman-compose exec app bun src/db/migrate.ts
```

For a local HTTPS check, use `CADDYFILE=./Caddyfile.local` and the high ports in
`.env.example`.

## Backup and restore

Back up into a host directory:

```console
$ ./backup.sh /srv/backups
```

Restore after stopping the app:

```console
$ podman-compose stop app
$ ./restore.sh /srv/backups/todos-....db
$ podman-compose start app
```

The backup runs a one-off container as root so it can write the host backup
directory. The app container itself runs as the unprivileged `bun` user.

## Systemd

Install `todo-web.service`, `todo-web-backup.service`, and
`todo-web-backup.timer` on the host. The unit assumes `/srv/todo-web` contains
this directory and the `.env` file.

## GitHub Actions

- `github/app-checks.yml` runs the app's tests on every push.
- `github/app-image.yml` pushes `ghcr.io/OWNER/todo-web:TAG` on a version tag.
- `github/app-deploy.yml` calls `deploy.sh` over SSH. It expects
  `DEPLOY_HOST`, `DEPLOY_USER`, and `DEPLOY_SSH_KEY` secrets.
