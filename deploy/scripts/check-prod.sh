#!/usr/bin/env bash
set -euo pipefail

# Pemeriksaan pra-deploy & kesehatan layanan produksi Nocturn Haven.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$ROOT_DIR/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "[GAGAL] File $ENV_FILE tidak ditemukan. Jalankan ./deploy/scripts/init-prod.sh lebih dulu." >&2
  exit 1
fi

python3 - "$ENV_FILE" <<'PY'
import sys
from pathlib import Path

env_path = Path(sys.argv[1])
values: dict[str, str] = {}
for raw_line in env_path.read_text(encoding="utf-8").splitlines():
    line = raw_line.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    key, val = line.split("=", 1)
    values[key.strip()] = val.strip().strip('"').strip("'")

errors: list[str] = []
warnings: list[str] = []

required = ("POSTGRES_PASSWORD", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD")
for key in required:
    val = values.get(key, "")
    if not val:
        errors.append(f"{key} masih kosong.")
    elif val.upper().startswith(("GANTI_", "CHANGE_ME", "CHANGEME", "REPLACE_ME")):
        errors.append(f"{key} masih memakai nilai placeholder.")

jwt_secret = values.get("JWT_SECRET", "")
if jwt_secret and (len(jwt_secret) < 32 or jwt_secret == "ganti-dengan-rahasia-panjang-yang-unik-dan-aman"):
    errors.append("JWT_SECRET harus minimal 32 karakter acak dan bukan nilai default.")

admin_pw = values.get("ADMIN_PASSWORD", "")
if admin_pw == "Admin1234":
    errors.append("ADMIN_PASSWORD tidak boleh memakai nilai default Admin1234 di produksi.")
elif admin_pw and len(admin_pw) < 8:
    errors.append("ADMIN_PASSWORD harus minimal 8 karakter.")

env_mode = values.get("ENVIRONMENT", "production").lower()
cookie_secure = values.get("COOKIE_SECURE", "true").lower()
site_url = values.get("SITE_URL", "")
domain = values.get("DOMAIN", "")

if env_mode == "production" and cookie_secure == "true" and site_url.startswith("http://"):
    warnings.append(
        "COOKIE_SECURE=true tetapi SITE_URL memakai http:// — browser akan menolak cookie sesi jika akses bukan HTTPS."
    )
if domain == "hotel.example.com":
    warnings.append("DOMAIN masih bernilai hotel.example.com; pastikan diganti dengan domain asli atau :80.")

for warn in warnings:
    print(f"[PERINGATAN] {warn}")
for err in errors:
    print(f"[GAGAL] {err}", file=sys.stderr)

if errors:
    sys.exit(1)
print("[OK] Konfigurasi .env lolos pemeriksaan.")
PY

if command -v docker >/dev/null 2>&1; then
  docker compose --project-directory "$ROOT_DIR" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" config -q
  echo "[OK] Konfigurasi Docker Compose ($COMPOSE_FILE) valid."
else
  echo "[INFO] Docker CLI tidak ditemukan; validasi Compose dilewati."
fi

if [[ "${1:-}" == "--live" ]]; then
  HEALTH_URL="${HEALTH_URL:-http://127.0.0.1/api/health?deep=1}"
  echo "Memeriksa endpoint kesehatan: $HEALTH_URL"
  curl -fsS "$HEALTH_URL"
  echo ""
  echo "[OK] Layanan aktif dan sehat."
fi
