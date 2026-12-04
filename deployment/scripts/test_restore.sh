#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

BACKUP="${1:?Provide the backup file path}"

test -s "$BACKUP"

DC=(docker compose --env-file .env.docker)

TEST_DB="houshbin_restore_$(date +%s)_$$"

"${DC[@]}" exec -T database \
    createdb -U houshbin "$TEST_DB"

cleanup() {
    "${DC[@]}" exec -T database \
        dropdb -U houshbin --if-exists "$TEST_DB"
}

trap cleanup EXIT

"${DC[@]}" exec -T database \
    pg_restore \
    -U houshbin \
    -d "$TEST_DB" \
    --no-owner \
    --no-privileges \
    --single-transaction \
    --exit-on-error < "$BACKUP"

"${DC[@]}" exec -T database \
    psql -U houshbin -d "$TEST_DB" \
    -v ON_ERROR_STOP=1 <<'SQL'

SELECT 'Raw records' AS component,
       COUNT(*) FROM raw.records

UNION ALL
SELECT 'Research observations',
       COUNT(*) FROM research.observations

UNION ALL
SELECT 'Quality issues',
       COUNT(*) FROM quality.issues

UNION ALL
SELECT 'Model configurations',
       COUNT(*) FROM ml.model_runs

UNION ALL
SELECT 'Model artifacts',
       COUNT(*) FROM ml.model_artifacts

UNION ALL
SELECT 'User accounts',
       COUNT(*) FROM identity.users;

SQL

echo "PASS: Database restoration successful"
