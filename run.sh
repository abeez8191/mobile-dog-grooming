#!/bin/sh

set -eu

SERVICE_NAME='web'

main() {
    docker compose up -d --no-build

    waitForRunningContainers

    docker compose exec -Ti $SERVICE_NAME python ../mobile_dog_grooming_app/manage.py migrate </dev/null
    docker compose exec -Ti $SERVICE_NAME chown -R www-data:www-data /var/log/django </dev/null

    echo "Up and running.."
    echo "Please head over to http://localhost:8000/ for your application"
}

waitForRunningContainers() {
    # 1. Wait up to 30 seconds for the container state to become "running"
    timeout=30
    elapsed=0
    while [ "$(docker compose ps --status running --services | grep "$SERVICE_NAME")" != "$SERVICE_NAME" ]; do
        if [ "$elapsed" -ge "$timeout" ]; then
            err "Error: Container '$SERVICE_NAME' did not reach the running state within ${timeout}s."
            docker compose logs --tail=20 "$SERVICE_NAME" >&2
            exit 1
        fi
        sleep 1
        elapsed=$((elapsed + 1))
    done

    # 2. Wait for the database to accept connections before migrating
    db_timeout=30
    db_elapsed=0
    until docker compose exec -T "$SERVICE_NAME" python ../mobile_dog_grooming_app/manage.py check --database default >/dev/null </dev/null 2>&1; do
        if [ "$db_elapsed" -ge "$db_timeout" ]; then
            err "Error: Database was not ready within ${db_timeout}s."
            docker compose logs --tail=20 >&2
            exit 1
        fi
        sleep 2
        db_elapsed=$((db_elapsed + 2))
    done

    return 0
}

main