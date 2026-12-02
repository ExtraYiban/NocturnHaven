#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$ROOT_DIR/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"
BACKUP_ROOT="${BACKUP_ROOT:-$ROOT_DIR/backups}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
TARGET_DIR="$BACKUP_ROOT/$TIMESTAMP"

COMPOSE_ARGS=(--project-directory "$ROOT_DIR" -f "$COMPOSE_FILE")
if [[ -f "$ENV_FILE" ]]; then
  COMPOSE_ARGS+=(--env-file "$ENV_FILE")
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-nocturnhaven}"
POSTGRES_DB="${POSTGRES_DB:-nocturnhaven}"

if ! docker compose "${COMPOSE_ARGS[@]}" ps --status running --services | grep -qx "db"; then
  echo "Service 'db' tidak sedang berjalan. Jalankan stack terlebih dahulu." >&2
  exit 1
fi

cleanup_on_error() {
  rm -rf "$TARGET_DIR"
}
trap cleanup_on_error ERR

mkdir -p "$TARGET_DIR"

echo "Membuat backup database PostgreSQL..."
docker compose "${COMPOSE_ARGS[@]}" exec -T db \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists \
  | gzip > "$TARGET_DIR/db.sql.gz"

if [[ ! -s "$TARGET_DIR/db.sql.gz" ]]; then
  echo "Backup database menghasilkan file kosong." >&2
  exit 1
fi

echo "Membuat backup berkas bukti pembayaran (/app/proofs)..."
if docker compose "${COMPOSE_ARGS[@]}" ps --status running --services | grep -qx "backend"; then
  docker compose "${COMPOSE_ARGS[@]}" exec -T backend \
    tar -czf - -C /app/proofs . > "$TARGET_DIR/proofs.tar.gz"
else
  docker compose "${COMPOSE_ARGS[@]}" run --rm -T --no-deps --entrypoint "" backend \
    tar -czf - -C /app/proofs . > "$TARGET_DIR/proofs.tar.gz"
fi

if [[ ! -s "$TARGET_DIR/proofs.tar.gz" ]]; then
  echo "Backup berkas bukti menghasilkan file kosong." >&2
  exit 1
fi

trap - ERR

if [[ -n "${BACKUP_KEEP_DAYS:-}" ]]; then
  find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime "+${BACKUP_KEEP_DAYS}" -exec rm -rf {} +
fi

echo "Backup selesai disimpan di: $TARGET_DIR"
ls -lh "$TARGET_DIR"
