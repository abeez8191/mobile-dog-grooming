#!/bin/sh

## AI Info:
# Used Gemini to improve existing install script

set -eu

REPO_URL="https://github.com/abeez8191/mobile-dog-grooming/archive/refs/heads/main.zip"
ZIP_FILE="mobile-dog-grooming-main.zip"
EXTRACT_DIR="mobile-dog-grooming-main"
SERVICE_NAME="mobile-dog-grooming-web" # Match the service name in your docker-compose.yml

err() {
    printf "%s\n" "$*" >&2
}

# 1. Verify required tools before doing any work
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
}

# 2. Download with explicit output filename (-o)
if [ ! -f "$ZIP_FILE" ]; then
    if ! curl -fSL -o "$ZIP_FILE" "$REPO_URL"; then
        rm -f "$ZIP_FILE"
        err "Unable to download repository. Please download the zip from the URL below, manually move it to this folder as '$ZIP_FILE', and run the command again."
        err "$REPO_URL"
        exit 1
    fi
fi

# 3. Overwrite without interactive prompts (-o)
unzip -oq "$ZIP_FILE"
cd "$EXTRACT_DIR"

# 4. Build and start containers using Docker Compose directly
docker compose build --progress quiet
docker compose up -d --no-build

# Wait briefly or verify container is running before exec
docker compose exec "$SERVICE_NAME" python ../mobile_dog_grooming_app/manage.py migrate

# 5. POSIX-compliant prompts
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
docker compose exec -e DJANGO_SUPERUSER_PASSWORD="$password" "$SERVICE_NAME" \
    python ../mobile_dog_grooming_app/manage.py createsuperuser --noinput --email "$email"

docker compose exec "$SERVICE_NAME" chown -R www-data:www-data /var/log/django

printf "\nInstallation complete. You can start the application by typing 'sh run.sh'\n"