#!/usr/bin/env bash

set -euo pipefail
umask 077

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

BACKUP_DIR="${HOUSHBIN_BACKUP_DIR:-$HOME/Backups/HOUSHBIN/docker}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$BACKUP_DIR/houshbin_${STAMP}.dump"
TEMP="${DEST}.partial"

trap 'rm -f "$TEMP"' EXIT

docker compose --env-file .env.docker \
    exec -T database \
    pg_dump \
    -U houshbin \
    -d houshbin \
    -Fc > "$TEMP"

test -s "$TEMP"

docker compose --env-file .env.docker \
    exec -T database \
    pg_restore --list < "$TEMP" > /dev/null

mv "$TEMP" "$DEST"
chmod 600 "$DEST"

echo "Backup created successfully:"
ls -lh "$DEST"
