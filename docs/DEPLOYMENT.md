# Panduan Hosting & Produksi — Nocturn Haven

Dokumen ini memandu tim DevOps untuk men-deploy **Nocturn Haven** ke server VPS, VM cloud, maupun platform PaaS berbasis Docker dengan aman, cepat, dan terukur.

## Arsitektur Produksi

```text
Internet (HTTPS :443 / HTTP :80)
   │
   ▼
Reverse Proxy (Caddy 2 / Nginx)
   ├── /api/health  ─────────────────────────▶ Frontend (Next.js standalone :3000)
   ├── /api/*       ─────────────────────────▶ Backend  (FastAPI + Uvicorn :8000)
   └── /*           ─────────────────────────▶ Frontend (Next.js standalone :3000)
                                                      │
                                            (API_INTERNAL_ORIGIN)
                                                      ▼
                                               Backend (:8000) ──▶ PostgreSQL 16 (internal)
                                                      │
                                                      ▼
                                               Volume /app/proofs
```

Karakteristik penting:
- **Satu origin untuk browser**: cookie sesi `hotel_session` (`httpOnly`, `SameSite=Lax`, `Secure` di HTTPS produksi) dikirim ke domain utama tanpa CORS.
- **Database & API tertutup dari publik**: pada `docker-compose.prod.yml`, PostgreSQL (`5432`) dan FastAPI (`8000`) hanya terbuka di jaringan internal Docker.
- **Image siap pindah environment**: Next.js `proxy.ts` membaca `API_INTERNAL_ORIGIN` / `BACKEND_ORIGIN` saat runtime, dan identitas hotel (`HOTEL_NAME`, `HOTEL_ADDRESS`, `HOTEL_PHONE`, `SITE_URL`) dibaca dari environment server tanpa perlu rebuild image.
- **Driver database fleksibel**: URL `postgres://` atau `postgresql://` dari penyedia managed database otomatis dinormalisasi ke `postgresql+psycopg://`.

---

## Opsi 1: Deploy Cepat di VPS (Docker Compose + HTTPS Otomatis)

Prasyarat server:
- Linux VPS (Ubuntu/Debian/Alpine) dengan **Docker** dan **Docker Compose v2** (`docker compose version`).
- Domain/subdomain yang DNS `A`/`AAAA`-nya sudah mengarah ke IP publik server (port `80` dan `443` terbuka di firewall).

### 1. Siapkan environment produksi

```bash
git clone <url-repo-anda> nocturnhaven
cd nocturnhaven

# Membuat .env berisi JWT_SECRET, POSTGRES_PASSWORD, dan ADMIN_PASSWORD acak yang kuat:
./deploy/scripts/init-prod.sh hotel.domainanda.com admin@domainanda.com
```

> **Catatan uji tanpa domain:** bila server belum memiliki domain dan hanya diakses via `http://IP_SERVER`, jalankan `./deploy/scripts/init-prod.sh :80 admin@nocturnhaven.com`. Script otomatis mengatur `COOKIE_SECURE=false` agar login berbasis cookie tidak ditolak browser di atas HTTP biasa. Saat domain HTTPS sudah siap, ubah `DOMAIN`, `SITE_URL`, dan `COOKIE_SECURE=true` di `.env`.

Periksa dan sesuaikan detail hotel & rekening pembayaran di `.env` (`HOTEL_NAME`, `HOTEL_ADDRESS`, `HOTEL_PHONE`, `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `EWALLET_NAME`, `EWALLET_NUMBER`).

### 2. Periksa konfigurasi dan jalankan stack produksi

```bash
# Validasi .env dan konfigurasi Docker Compose sebelum menyalakan container:
./deploy/scripts/check-prod.sh

docker compose -f docker-compose.prod.yml up -d --build
```

Container `backend` otomatis menjalankan:
1. Validasi konfigurasi keamanan produksi (`JWT_SECRET` minimal 32 karakter dan bukan placeholder, serta bukan nilai placeholder `GANTI_*`).
2. Pemeriksaan direktori penyimpanan bukti (`PROOF_STORAGE_DIR`).
3. Menunggu PostgreSQL siap.
4. Migrasi skema `alembic upgrade head` dan bootstrap **hanya akun Admin awal** (`scripts/seed.py` mode produksi) di bawah PostgreSQL advisory lock (aman jika menjalankan beberapa replika sekaligus).

### 3. Verifikasi layanan

```bash
docker compose -f docker-compose.prod.yml ps
./deploy/scripts/check-prod.sh --live
```

Buka `https://hotel.domainanda.com`, masuk ke `/login` memakai `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dari `.env`, lalu tambahkan tipe kamar dan unit kamar melalui `/admin/room-types` dan `/admin/rooms`.

---

## Opsi 2: Deploy di Belakang Nginx Host atau Cloudflare Tunnel

Jika server sudah menjalankan Nginx, Traefik, atau `cloudflared` di host dan port `80`/`443` sudah dipakai:

1. Jalankan Compose dengan override proxy eksternal agar container hanya mengikat `127.0.0.1`:
   ```bash
   docker compose -f docker-compose.prod.yml -f deploy/nginx/docker-compose.external-proxy.yml up -d --build
   ```
2. Salin template virtual host Nginx [deploy/nginx/nocturnhaven.conf](../deploy/nginx/nocturnhaven.conf) ke `/etc/nginx/sites-available/nocturnhaven.conf`, sesuaikan `server_name`, aktifkan, lalu pasang TLS via Certbot:
   ```bash
   sudo ln -s /etc/nginx/sites-available/nocturnhaven.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d hotel.domainanda.com
   ```
3. Jika proxy/CDN mengganti header `Host`, tambahkan domain publik ke `SERVER_ACTIONS_ALLOWED_ORIGINS=hotel.domainanda.com` di `.env`.

---

## Opsi 3: Deploy ke PaaS (Coolify, Dokploy, Railway, Render, Fly.io)

Jika memakai platform terkelola yang membangun masing-masing Dockerfile secara terpisah:

| Layanan | Context / Root | Port | Healthcheck | Volume Persisten |
|---|---|---|---|---|
| Database | Managed PostgreSQL 16 | `5432` | bawaan platform | bawaan platform |
| Backend | `./backend` | `8000` | `GET /api/v1/health` | `/app/proofs` |
| Frontend | `./frontend` | `3000` | `GET /api/health` | tidak perlu |

Pada layanan Frontend:
- Arahkan `BACKEND_ORIGIN` dan `API_INTERNAL_ORIGIN` ke URL internal service Backend (mis. `http://backend.railway.internal:8000` atau `http://backend:8000`).
- Jika reverse proxy PaaS hanya mengarahkan seluruh traffic ke Frontend, Next.js `proxy.ts` tetap meneruskan `/api/*` ke `API_INTERNAL_ORIGIN`/`BACKEND_ORIGIN` saat runtime secara transparan.

---

## Referensi Variabel Environment

| Variabel | Wajib (Prod) | Default | Fungsi |
|---|---|---|---|
| `DOMAIN` | Ya (Caddy) | `:80` | Domain publik untuk TLS otomatis, atau `:80` untuk HTTP |
| `SITE_URL` | Ya | `http://localhost` | URL publik situs untuk `metadataBase` |
| `POSTGRES_DB` | Ya | `nocturnhaven` | Nama database PostgreSQL |
| `POSTGRES_USER` | Ya | `nocturnhaven` | User database PostgreSQL |
| `POSTGRES_PASSWORD` | Ya | — | Password database PostgreSQL |
| `DATABASE_URL` | Di PaaS | dibentuk Compose | Mendukung `postgres://`, `postgresql://`, atau `postgresql+psycopg://` |
| `ENVIRONMENT` | Ya | `production` | Mengaktifkan validasi keamanan, menonaktifkan `/docs` & demo seed |
| `JWT_SECRET` | Ya | — | Rahasia penandatangan sesi JWT, minimal 32 karakter acak |
| `JWT_EXPIRE_SECONDS` | Tidak | `28800` | Masa berlaku cookie sesi (detik, default 8 jam) |
| `COOKIE_SECURE` | Tidak | `true` di prod | Set `false` sementara hanya jika mengakses via HTTP tanpa TLS |
| `ENABLE_API_DOCS` | Tidak | `false` di prod | Set `true` jika perlu membuka `/docs` OpenAPI |
| `TRUSTED_HOSTS` | Tidak | `*` | Daftar host publik diizinkan (pisahkan koma); `INTERNAL_TRUSTED_HOSTS` otomatis digabung agar healthcheck & SSR tetap jalan |
| `INTERNAL_TRUSTED_HOSTS` | Tidak | `127.0.0.1,localhost,backend` | Host internal Docker/loopback yang selalu diizinkan saat `TRUSTED_HOSTS` dibatasi |
| `RUN_MIGRATIONS` / `RUN_SEED` | Tidak | `true` | Set `false` jika migrasi/seed dijalankan lewat job terpisah |
| `ADMIN_EMAIL` | Ya | — | Email Admin awal yang dibuat saat DB kosong |
| `ADMIN_PASSWORD` | Ya | — | Password Admin awal (tidak boleh `Admin1234` di produksi) |
| `SEED_DEMO_DATA` | Tidak | `false` di prod | Pastikan `false` di produksi agar tidak membuat data demo |
| `PROOF_STORAGE_DIR` | Tidak | `/app/proofs` | Lokasi penyimpanan bukti pembayaran (harus volume persisten) |
| `UVICORN_WORKERS` | Tidak | `2` | Jumlah worker Uvicorn |
| `LOG_LEVEL` | Tidak | `INFO` | Level log aplikasi (`INFO`, `WARNING`, `ERROR`) |
| `BACKEND_ORIGIN` | Ya (Frontend) | `http://localhost:8000` | Origin backend untuk proxy Next.js saat runtime |
| `API_INTERNAL_ORIGIN` | Disarankan | `BACKEND_ORIGIN` | Origin jaringan internal untuk SSR & healthcheck deep |
| `SERVER_ACTIONS_ALLOWED_ORIGINS` | Opsional | kosong | Daftar domain ekstra untuk Next.js Server Actions di balik CDN |
| `HOTEL_NAME` / `HOTEL_ADDRESS` / `HOTEL_PHONE` | Tidak | nilai default | Identitas hotel yang tampil di UI saat runtime |
| `BANK_NAME` / `BANK_ACCOUNT_NUMBER` / `EWALLET_NAME` / `EWALLET_NUMBER` | Tidak | nilai default | Instruksi rekening pembayaran yang tampil ke tamu |

---

## Operasional Harian (Backup, Restore, Update)

### Backup & Restore

```bash
# Backup database PostgreSQL (terkompresi) + berkas bukti pembayaran ke ./backups/<timestamp>/
./deploy/scripts/backup.sh

# Contoh cron harian pukul 02:00 dengan retensi 14 hari:
# 0 2 * * * cd /opt/nocturnhaven && BACKUP_KEEP_DAYS=14 ./deploy/scripts/backup.sh >> /var/log/nocturnhaven-backup.log 2>&1

# Memulihkan dari direktori backup tertentu:
./deploy/scripts/restore.sh ./backups/20261202-020000
```

### Pembaruan Aplikasi (Upgrade)

```bash
git pull origin master
./deploy/scripts/backup.sh
docker compose -f docker-compose.prod.yml up -d --build
```

### Pemecahan Masalah Umum

- **Backend langsung berhenti saat start di produksi (`JWT_SECRET wajib diubah`)**: pastikan `JWT_SECRET` di `.env` sudah diganti dengan string acak minimal 32 karakter (`openssl rand -hex 32`).
- **Login berhasil (HTTP 200) tetapi langsung terlempar ke `/login`**: jika Anda mengakses aplikasi lewat `http://IP_SERVER` (tanpa HTTPS), browser menolak cookie `Secure`. Set `COOKIE_SECURE=false` sementara di `.env` dan restart `backend`, lalu kembalikan ke `true` setelah HTTPS aktif.
- **Healthcheck**:
  - Backend liveness: `GET /health`
  - Backend readiness (cek PostgreSQL & folder bukti): `GET /api/v1/health`
  - Frontend liveness: `GET /api/health`
  - Frontend + Backend deep check: `GET /api/health?deep=1`
