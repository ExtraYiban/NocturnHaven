#!/bin/sh
set -eu

if [ "${1:-server}" != "server" ]; then
  exec "$@"
fi

# Validasi awal sebelum menjalankan migrasi/aplikasi di produksi.
if [ "${ENVIRONMENT:-development}" = "production" ]; then
  python -c "from app.core.config import get_settings; get_settings().validate_production_config()"
fi

# Pastikan direktori penyimpanan bukti pembayaran dapat ditulisi oleh appuser (UID 10001).
python - <<'PY'
import os, sys
from app.core.config import get_settings

proof_dir = get_settings().proof_dir
try:
    proof_dir.mkdir(parents=True, exist_ok=True)
except OSError as exc:
    print(f"Gagal membuat PROOF_STORAGE_DIR ({proof_dir}): {exc}", file=sys.stderr)
    sys.exit(1)
if not os.access(proof_dir, os.W_OK):
    print(
        f"PROOF_STORAGE_DIR ({proof_dir}) tidak dapat ditulisi oleh UID {os.getuid()}. "
        "Pastikan permission/ownership volume sesuai (UID 10001).",
        file=sys.stderr,
    )
    sys.exit(1)
PY

# Tunggu PostgreSQL siap jika belum memakai healthcheck eksternal.
if [ "${WAIT_FOR_DB:-true}" = "true" ]; then
  python - <<'PY'
import sys, time
from sqlalchemy import create_engine, text
from app.core.config import get_settings

url = get_settings().database_url
for attempt in range(1, 31):
    try:
        engine = create_engine(url, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        engine.dispose()
        sys.exit(0)
    except Exception as exc:
        print(f"Menunggu database siap (percobaan {attempt}/30): {exc}", flush=True)
        time.sleep(2)
print("Database tidak merespons tepat waktu.", file=sys.stderr)
sys.exit(1)
PY
fi

# Jalankan migrasi & bootstrap di bawah PostgreSQL advisory lock agar aman saat multi-replika.
if [ "${RUN_MIGRATIONS:-true}" = "true" ] || [ "${RUN_SEED:-true}" = "true" ]; then
  python - <<'PY'
import os, subprocess, sys
from sqlalchemy import create_engine, text
from app.core.config import get_settings

LOCK_ID = 84726190
run_migrations = os.environ.get("RUN_MIGRATIONS", "true") == "true"
run_seed = os.environ.get("RUN_SEED", "true") == "true"
sub_env = os.environ.copy()
if not sub_env.get("PYTHONPATH"):
    sub_env["PYTHONPATH"] = os.getcwd()

engine = create_engine(get_settings().database_url, pool_pre_ping=True)
try:
    with engine.connect() as conn:
        conn.execute(text("SELECT pg_advisory_lock(:lock_id)"), {"lock_id": LOCK_ID})
        conn.commit()
        try:
            if run_migrations:
                print("Menjalankan migrasi Alembic...", flush=True)
                subprocess.run(["alembic", "upgrade", "head"], check=True, env=sub_env)
            if run_seed:
                print("Menjalankan inisialisasi data...", flush=True)
                subprocess.run([sys.executable, "scripts/seed.py"], check=True, env=sub_env)
        finally:
            conn.execute(text("SELECT pg_advisory_unlock(:lock_id)"), {"lock_id": LOCK_ID})
            conn.commit()
finally:
    engine.dispose()
PY
fi

WORKERS="${UVICORN_WORKERS:-2}"
if [ "${ENVIRONMENT:-development}" != "production" ]; then
  WORKERS="${UVICORN_WORKERS:-1}"
fi

exec uvicorn app.main:app \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --workers "$WORKERS" \
  --proxy-headers \
  --forwarded-allow-ips "${FORWARDED_ALLOW_IPS:-*}" \
  --no-server-header \
  --timeout-graceful-shutdown "${GRACEFUL_TIMEOUT:-15}"
