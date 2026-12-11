---
title: Deploy to a Linux host
description: Pull an image, migrate the volume, start Compose, and check health.
---

The production host needs Podman, Compose, Caddy, and a directory. The deploy
script pulls the image, backs up an existing database, runs the migration, starts
the stack, and polls the public health URL. A failure keeps the old containers
running and prints the recent app log.

## New words

| Word | Meaning |
| --- | --- |
| host | the Linux machine that runs the containers |
| image tag | a label such as `v1` that names one build |
| deploy script | the sequence that moves a host to a new image |
| systemd unit | a service definition the host starts at boot |
| rollback | start the previous image after a bad deploy |

## The host layout

```text
/srv/todo-web/
  compose.yaml
  Caddyfile
  .env
  deploy.sh
  backup.sh
  restore.sh
  todo-web.service
  todo-web-backup.service
  todo-web-backup.timer
```

The `.env` holds the domain, database path, secret, and image tag. It is not in
Git. The Caddy data and the SQLite data live in named volumes.

## The deploy script

<!-- verify: deploy/deploy.sh -->
```bash title="deploy/deploy.sh"
#!/usr/bin/env bash
set -euo pipefail

image="${1:?pass the image tag, for example ghcr.io/owner/todo-web:v1}"
cd "$(dirname "$0")"

podman pull "$image"

volume="${TODO_VOLUME:-todo-web_todo-data}"
if podman volume exists "$volume" >/dev/null 2>&1 || podman volume inspect "$volume" >/dev/null 2>&1; then
	./backup.sh backups >/dev/null
fi

podman run --rm \
	--env-file .env \
	--volume "$volume":/data \
	"$image" \
	bun src/db/migrate.ts

TODO_IMAGE="$image" podman-compose -f compose.yaml up -d

health_url="${BASE_URL:-https://localhost}/health"
for _ in $(seq 1 30); do
	if curl -fsS "$health_url" >/dev/null; then
		echo "healthy: $health_url"
		exit 0
	fi
	sleep 2
done

echo "health check failed; recent app logs:" >&2
podman-compose -f compose.yaml logs --tail 50 app >&2
exit 1
```

The backup happens before the migration. The migration runs in a one-off
container against the same volume. Compose then replaces the app container and
Caddy keeps the public port.

## Run it

```console
$ ssh deploy@todo.example
$ cd /srv/todo-web
$ ./deploy.sh ghcr.io/owner/todo-web:v1
healthy: https://todo.example/health
```

The first deploy creates the volume and the Caddy certificates. Later deploys
back up the old database and apply only the new migrations. The host keeps the
last image in the Podman store, so a failed health check can return to the
previous tag without rebuilding.

## systemd

`todo-web.service` starts Compose at boot. The backup timer runs the backup
service once a day. A host reboot brings the stack back without a login.

```console
$ sudo systemctl enable --now todo-web.service
$ sudo systemctl enable --now todo-web-backup.timer
```

The units are installed once and then run at boot and on the timer.

## If something went wrong

**`healthy` never prints**: read the app log and the Caddy log. The deploy
script prints the app tail; Caddy errors usually mean a TLS or DNS problem.

**The site returns `502`**: the app container is unhealthy. Check the migration
output and the database volume permissions.

## Save this step

```console
$ git add deploy/deploy.sh deploy/todo-web.service
$ git commit -m "Deploy the stack to a Linux host"
```

Next, publish the image and deploy on a version tag.

Next: [publish and deploy on every tag](/learn-ts-web/part-8/publish-and-deploy-on-every-tag/).
