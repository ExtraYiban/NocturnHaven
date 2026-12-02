#!/usr/bin/env bash
set -euo pipefail

# Menyiapkan file `.env` produksi dengan rahasia acak yang kuat.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
TEMPLATE="$ROOT_DIR/.env.production.example"

DOMAIN_ARG="${1:-}"
ADMIN_EMAIL_ARG="${2:-}"

if [[ -f "$ENV_FILE" ]]; then
  echo "File $ENV_FILE sudah ada. Hapus atau cadangkan terlebih dahulu jika ingin membuat ulang."
  exit 1
fi

gen_hex() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex "$1"
  else
    python3 -c "import secrets; print(secrets.token_hex($1))"
  fi
}

gen_pass() {
  python3 -c "import secrets, string; chars = string.ascii_letters + string.digits; print(''.join(secrets.choice(chars) for _ in range(20)))"
}

DB_PASS="$(gen_hex 20)"
JWT_KEY="$(gen_hex 32)"
ADMIN_PASS="$(gen_pass)"

cp "$TEMPLATE" "$ENV_FILE"

RAW_DOMAIN="${DOMAIN_ARG:-:80}"
RAW_DOMAIN="${RAW_DOMAIN%/}"

if [[ "$RAW_DOMAIN" == ":80" ]]; then
  DOMAIN_VAL=":80"
  SITE_URL_VAL="http://localhost"
  COOKIE_SEC_VAL="false"
elif [[ "$RAW_DOMAIN" == http://* ]]; then
  DOMAIN_VAL=":80"
  SITE_URL_VAL="$RAW_DOMAIN"
  COOKIE_SEC_VAL="false"
else
  CLEAN_HOST="${RAW_DOMAIN#https://}"
  DOMAIN_VAL="$CLEAN_HOST"
  SITE_URL_VAL="https://${CLEAN_HOST}"
  COOKIE_SEC_VAL="true"
fi

ADMIN_EMAIL_VAL="${ADMIN_EMAIL_ARG:-admin@nocturnhaven.com}"

python3 - "$ENV_FILE" "$DB_PASS" "$JWT_KEY" "$ADMIN_PASS" "$DOMAIN_VAL" "$SITE_URL_VAL" "$COOKIE_SEC_VAL" "$ADMIN_EMAIL_VAL" <<'PY'
import sys
from pathlib import Path

path, db_pass, jwt_key, admin_pass, domain, site_url, cookie_sec, admin_email = sys.argv[1:]
text = Path(path).read_text(encoding="utf-8")
replacements = {
    "POSTGRES_PASSWORD=GANTI_PASSWORD_DB_YANG_KUAT": f"POSTGRES_PASSWORD={db_pass}",
    "JWT_SECRET=GANTI_DENGAN_HASIL_OPENSSL_RAND_HEX_32": f"JWT_SECRET={jwt_key}",
    "ADMIN_PASSWORD=GANTI_PASSWORD_ADMIN_YANG_KUAT": f"ADMIN_PASSWORD={admin_pass}",
    "DOMAIN=hotel.example.com": f"DOMAIN={domain}",
    "SITE_URL=https://hotel.example.com": f"SITE_URL={site_url}",
    "COOKIE_SECURE=true": f"COOKIE_SECURE={cookie_sec}",
    "ADMIN_EMAIL=admin@hotel.example.com": f"ADMIN_EMAIL={admin_email}",
}
for old, new in replacements.items():
    text = text.replace(old, new)
Path(path).write_text(text, encoding="utf-8")
PY

chmod 600 "$ENV_FILE"

echo "Berhasil membuat $ENV_FILE (permission 600)."
echo "  DOMAIN        : $DOMAIN_VAL"
echo "  SITE_URL      : $SITE_URL_VAL"
echo "  COOKIE_SECURE : $COOKIE_SEC_VAL"
echo "  ADMIN_EMAIL   : $ADMIN_EMAIL_VAL"
echo "  ADMIN_PASSWORD: $ADMIN_PASS"
echo ""
echo "Simpan kredensial Admin di atas lalu periksa detail hotel/rekening di .env sebelum menjalankan:"
echo "  ./deploy/scripts/check-prod.sh"
echo "  docker compose -f docker-compose.prod.yml up -d --build"
