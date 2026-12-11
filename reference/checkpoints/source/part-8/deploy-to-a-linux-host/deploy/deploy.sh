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
