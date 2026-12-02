# Nocturn Haven — Sistem Manajemen Hotel (MVP)

Implementasi dari `SRS-Hotel.md`: reservasi kamar untuk tamu dan verifikasi serta operasional harian untuk Admin. Seluruh antarmuka berbahasa Indonesia.

## Stack

- Backend: Python 3.12, FastAPI, SQLAlchemy 2.0 typed, Alembic, Pydantic v2, PostgreSQL, argon2, PyJWT, pytest.
- Frontend: Next.js 16 (App Router), TypeScript strict, Tailwind CSS, React Hook Form, Zod, TanStack Query, react-day-picker, lucide-react.
- Satu origin: `/api/*` di-rewrite Next.js ke FastAPI. Cookie sesi httpOnly + SameSite=Lax.

## Menjalankan dengan Docker Compose

```bash
cp .env.example .env
# Ubah JWT_SECRET, ADMIN_PASSWORD, dan kredensial database sebelum produksi.
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend (API + OpenAPI): http://localhost:8000/docs
- Database: localhost:5432

Compose menjalankan migrasi Alembic dan seed otomatis sebelum Uvicorn start.

## Hosting & Deployment Produksi (DevOps)

Untuk deploy ke server VPS / internet (Docker Compose produksi, Caddy HTTPS otomatis, Nginx, PaaS, backup & restore), lihat panduan lengkap di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md):

```bash
./deploy/scripts/init-prod.sh hotel.domainanda.com admin@domainanda.com
docker compose -f docker-compose.prod.yml up -d --build
```

## Menjalankan tanpa Docker (pengembangan lokal)

Prasyarat: PostgreSQL berjalan, Python 3.12+, Node 20+.

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
export DATABASE_URL='postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven'
cd backend
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8000
```

Di terminal lain:

```bash
cd frontend
npm install
echo 'BACKEND_ORIGIN=http://localhost:8000' > .env.local
npm run dev
```

## Akun seed

| Peran | Email | Kata sandi |
|---|---|---|
| Admin | `admin@nocturnhaven.com` | `Admin1234` |
| Guest (demo) | `tamu@nocturnhaven.com` | `Tamu1234` |

Email Admin dan kata sandinya dapat diubah lewat `ADMIN_EMAIL` / `ADMIN_PASSWORD` pada `.env`. Seed juga membuat 3 tipe kamar, 12 unit kamar, dan 5 booking dengan status beragam (termasuk satu ulasan).

## Pengujian

```bash
cd backend
export TEST_DATABASE_URL='postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven_test'
python -m pytest          # unit + integrasi AC-01..AC-11 + konkurensi + audit performa
```

Database uji dibuat/drop otomatis oleh fixture dan memakai PostgreSQL nyata agar `SELECT ... FOR UPDATE` benar-benar diuji.

Frontend:

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
npx playwright test
```

Bukti lengkap hasil uji dan keputusan dicatat di `docs/VERIFICATION.md`, `docs/DECISIONS.md`, dan `docs/TRACEABILITY.md`.

## Struktur

```
backend/app/domain        # entitas, value object, state machine, rules, ports
backend/app/application   # service cases-of-use
backend/app/infrastructure# ORM repo, UoW, security, storage, clock
backend/app/api/v1        # router, schema, dependency injection
backend/alembic           # skema Lampiran A + 2 kolom waktu check-in/out
frontend/app              # halaman App Router
frontend/components       # komponen desain & fitur
docs                      # keputusan, traceability, arsitektur, verifikasi
```

Tidak ada fitur di luar cakupan SRS Bagian 10 yang diimplementasikan.
