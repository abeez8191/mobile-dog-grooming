#!/bin/sh

## AI Info:
# Used Gemini to improve existing install script

set -eu

REPO_URL="https://github.com/abeez8191/mobile-dog-grooming/archive/refs/heads/main.zip"
ZIP_FILE="mobile-dog-grooming-main.zip"
EXTRACT_DIR="mobile-dog-grooming-main"
SERVICE_NAME="web" # Match the service name in your docker-compose.yml

main() {
    checkPrerequisites
    downloadAndExtractFiles
    startDockerContainers

    # Create the database tables
    docker compose exec -T "$SERVICE_NAME" python ../mobile_dog_grooming_app/manage.py migrate </dev/null

    createSuperuser

    # Clean up file permissions if they were changed in any of the commands previously
    docker compose exec -T "$SERVICE_NAME" chown -R www-data:www-data /var/log/django </dev/null

    printf "\nInstallation complete. Your application is running on http://localhost:8000/. In order to start it again, run 'sh run.sh' inside the $EXTRACT_DIR directory\n" >/dev/tty
}

err() {
    printf "%s\n" "$*" >&2
}

# 1. Verify required tools before doing any work
checkPrerequisites() {
    for cmd in curl unzip docker; do
        if ! command -v "$cmd" >/dev/null 2>&1; then
            err "Error: '$cmd' is not installed. Please install it before continuing."
            [ "$cmd" = "docker" ] && err "https://docs.docker.com/engine/install/"
            exit 1
        fi
    done

    if ! docker compose version >/dev/null 2>&1; then
        err "Error: 'docker compose' plugin is not available."
        exit 1
    fi

    if [ ! -r /dev/tty ]; then
        err "Error: No interactive terminal (/dev/tty) available for password input."
        exit 1
    fi
}

createSuperuser() {
    email=""
    while [ -z "$email" ]; do
        printf "Enter admin email: " >/dev/tty
        read -r email </dev/tty
    done

    password=""
    confirmPassword=""
    while true; do
        getPasswordFromTty
        if [ -z "$password" ]; then
            printf "\nPassword cannot be empty. Try again.\n" >/dev/tty
        elif [ "$password" != "$confirmPassword" ]; then
            printf "\nPasswords do not match. Try again.\n" >/dev/tty
        else
            break
        fi
    done

    # 6. Pass password via environment variable without -i
    docker compose exec -T -e DJANGO_SUPERUSER_PASSWORD="$password" "$SERVICE_NAME" \
        python ../mobile_dog_grooming_app/manage.py createsuperuser --noinput --email "$email" </dev/null
}

downloadAndExtractFiles() {
    if [ ! -f "$ZIP_FILE" ]; then
        if ! curl -fSL -o "$ZIP_FILE" "$REPO_URL"; then
            rm -f "$ZIP_FILE"
            err "Unable to download repository. Please download the zip from the URL below, manually move it to this folder as '$ZIP_FILE', and run the command again."
            err "$REPO_URL"
            exit 1
        fi
    fi

    unzip -oq "$ZIP_FILE"
    cd "$EXTRACT_DIR"
}

getPasswordFromTty() {
    stty_orig=$(stty -g </dev/tty)
    trap 'stty "$stty_orig" </dev/tty; exit 1' INT TERM
    trap 'stty "$stty_orig" </dev/tty' EXIT

    printf "Enter password: " >/dev/tty
    stty -echo </dev/tty
    read -r password </dev/tty || true
    stty echo </dev/tty
    printf "\n" >/dev/tty

    printf "Confirm Password: " >/dev/tty
    stty -echo </dev/tty
    read -r confirmPassword </dev/tty || true
    stty echo </dev/tty
    printf "\n" >/dev/tty

    stty "$stty_orig" </dev/tty
    trap - EXIT INT TERM

    return 0
}

startDockerContainers() {
    docker compose --progress quiet build
    docker compose up -d --no-build

    waitForRunningContainers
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