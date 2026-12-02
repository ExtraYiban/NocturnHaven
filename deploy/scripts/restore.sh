#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$ROOT_DIR/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"

BACKUP_DIR="${1:-}"
AUTO_YES="${2:-}"

if [[ -z "$BACKUP_DIR" || ! -d "$BACKUP_DIR" ]]; then
  echo "Penggunaan: $0 <direktori-backup> [--yes]"
  exit 1
fi

if [[ ! -f "$BACKUP_DIR/db.sql.gz" ]]; then
  echo "File $BACKUP_DIR/db.sql.gz tidak ditemukan."
  exit 1
fi

if [[ "$AUTO_YES" != "--yes" ]]; then
  read -r -p "PERINGATAN: Data database dan bukti saat ini akan ditimpa. Lanjutkan? [y/N] " reply
  if [[ ! "$reply" =~ ^[Yy]$ ]]; then
    echo "Dibatalkan."
    exit 0
  fi
fi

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

echo "Menghentikan sementara service backend agar restore konsisten..."
docker compose "${COMPOSE_ARGS[@]}" stop backend >/dev/null 2>&1 || true

echo "Memulihkan database PostgreSQL dari $BACKUP_DIR/db.sql.gz..."
gunzip -c "$BACKUP_DIR/db.sql.gz" \
  | docker compose "${COMPOSE_ARGS[@]}" exec -T db \
      psql -v ON_ERROR_STOP=1 --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB"

if [[ -f "$BACKUP_DIR/proofs.tar.gz" ]]; then
  echo "Memulihkan bukti pembayaran dari $BACKUP_DIR/proofs.tar.gz..."
  docker compose "${COMPOSE_ARGS[@]}" run --rm -T --no-deps --entrypoint "" backend \
    sh -c 'rm -rf /app/proofs/* /app/proofs/.[!.]* /app/proofs/..?* 2>/dev/null || true; tar -xzf - -C /app/proofs' \
    < "$BACKUP_DIR/proofs.tar.gz"
fi

echo "Menjalankan kembali service backend..."
docker compose "${COMPOSE_ARGS[@]}" up -d backend

echo "Pemulihan selesai."
