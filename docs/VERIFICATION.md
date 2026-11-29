# Verifikasi implementasi

Dokumen ini mencatat perintah yang benar-benar dijalankan dan hasilnya. Tidak ada hasil yang diperkirakan atau klaim untuk test yang tidak dijalankan.

## 1. Environment

| Item | Nilai / catatan |
|---|---|
| Backend | FastAPI, SQLAlchemy 2.0 typed, Alembic, Pydantic v2, argon2-cffi, PyJWT, pytest |
| Runtime Python | 3.14.4 pada environment ini (SRS menargetkan 3.12; deviasi T-08 dicatat di `docs/DECISIONS.md`) |
| PostgreSQL | Server lokal socket `/tmp/opencode`, port `55432`; database `nocturnhaven` |
| Frontend | Next.js 16.4.6 App Router, React 19, TypeScript strict, Tailwind 4, RHF + Zod, TanStack Query, react-day-picker, lucide-react, `next/font` |
| Browser e2e | Google Chrome yang tersedia (`channel: "chrome"`), Playwright 1.65.1; tidak mengunduh browser tambahan (T-09) |
| Docker | CLI tidak tersedia; `docker-compose.yml` hanya diperiksa secara struktural, tidak dijalankan (T-08) |
| Kredensial seed | Admin `admin@nocturnhaven.com` / `Admin1234`, Guest `tamu@nocturnhaven.com` / `Tamu1234` |

## 2. Migrasi dan seed

```bash
cd backend
export DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432'
export PYTHONPATH=.
.venv/bin/python -m alembic downgrade base
.venv/bin/python -m alembic upgrade head
.venv/bin/python scripts/seed.py
```

Hasil:

```text
Running downgrade 0001_initial -> , Skema awal sesuai Lampiran A SRS (+ checked_in_at / checked_out_at).
Running upgrade  -> 0001_initial, Skema awal sesuai Lampiran A SRS (+ checked_in_at / checked_out_at).
Seed selesai: Admin=admin@nocturnhaven.com, Guest=tamu@nocturnhaven.com, tipe=3, kamar=12, booking=5.
```

Tipe kamar seed: `Standard`, `Deluxe`, `Suite` (sesuai SRS Bagian 1.5 dan brief). Migrasi menambah dua kolom aditif `bookings.checked_in_at` dan `bookings.checked_out_at` serta indeks availability sesuai keputusan D-01…D-15.

## 3. Backend: unit + integrasi + konkurensi + performa

```bash
cd backend
DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432' \
TEST_DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven_verify?host=/tmp/opencode&port=55432' \
PYTHONPATH=. .venv/bin/python -m pytest -v -s
```

Hasil akhir:

```text
AUDIT-PERF katalog beranda: 0.007s
AUDIT-PERF availability: 0.016s
AUDIT-PERF daftar booking: 0.041s
62 passed, 1 warning in 7.61s
```

Pengukuran HTTP langsung terhadap `next start` + `uvicorn` pada data seed:
- `GET /` (beranda SSR + `cachedRoomTypes`): `200`, `0.029s`
- `GET /rooms?check_in=2026-12-01&check_out=2026-12-03&guests=2`: `200`, `0.025s`
- `GET /api/v1/availability?...` (melalui rewrite Next.js): `200`, `0.022s`

Warning tunggal berasal dari Starlette/FastAPI TestClient yang menyarankan `httpx2`; tidak berasal dari logika aplikasi dan tidak menggagalkan test.

Cakupan otomatis:

- `tests/unit`: BR-01…BR-04, state machine Booking, aturan pembayaran dan review, value object, LSP kontrak state/rule/repository, polimorfisme `Guest`/`Admin`, serta kontrak `PaymentVerifier`.
- `tests/integration/test_acceptance.py`: AC-01…AC-11, FR-USER-01/02 (termasuk pencabutan token langsung saat dinonaktifkan), penghapusan kamar ditolak saat punya booking (D-13), filter `status=ALL` pada `/admin/payments`, antrean `GET /admin/bookings/needing-action`, lokalisasi pesan `fields` validasi (NFR-USE-02), konkurensi double booking dengan 6 thread paralel pada PostgreSQL nyata, dan audit performa 200 kamar + 2.000 booking.

## 4. Frontend: lint, tipe, dan build

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

Hasil:

```text
> eslint
(no output, 0 error, 0 warning)

> tsc --noEmit
(no output)

> next build
✓ Compiled successfully in 385ms
✓ Running TypeScript ... Finished TypeScript in 1721ms
✓ Generating static pages using 15 workers (5/5) in 242ms
```

Rute yang dibangun: `/`, `/admin`, `/admin/bookings`, `/admin/payments`, `/admin/room-types`, `/admin/rooms`, `/admin/users`, `/booking/new`, `/bookings`, `/bookings/[id]`, `/login`, `/register`, `/rooms`, plus `Proxy (Middleware)`.

## 5. Frontend: e2e melalui antarmuka

```bash
cd frontend
PYTHON_BIN=/home/zak/Work/nocturnhaven/backend/.venv/bin/python npm run test:e2e
```

Hasil akhir:

```text
Running 4 tests using 1 worker

✓ 1 [chromium] › e2e/acceptance.spec.ts:29:1 › AC-11: registrasi sampai review melalui antarmuka (9.3s)
✓ 2 [chromium] › e2e/acceptance.spec.ts:110:1 › AC-09: Guest tidak dapat mengakses halaman Admin (1.8s)
✓ 3 [chromium] › e2e/acceptance.spec.ts:116:1 › NFR-USE-01: Visitor lanjut ke reservasi setelah masuk (1.5s)
✓ 4 [chromium] › e2e/acceptance.spec.ts:132:1 › D-09 & Admin UX: dialog batal CONFIRMED, dropdown kamar cepat, filter pembayaran, perlu tindakan (4.4s)

4 passed (21.0s)
```

## 6. Kontrak error seragam

Semua handler di `backend/app/main.py` menghasilkan:

```json
{"error": {"code": "VALIDATION_ERROR", "message": "Beberapa input tidak valid. Periksa kembali formulir Anda.", "fields": [{"field": "check_out_date", "message": "Tanggal check-out harus setelah tanggal check-in"}]}}
```

Kode yang dipakai: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `BUSINESS_RULE_VIOLATION`, `DOMAIN_ERROR`, `HTTP_ERROR`, `INTERNAL_ERROR`. Pesan validasi bawaan Pydantic/FastAPI juga diterjemahkan lewat `localized_validation_message()`.

## 7. Audit UX, tombol per layar, dan aksesibilitas

| Layar | Tombol / aksi & kaitan SRS |
|---|---|
| `/` | `Lihat kamar tersedia` → `FR-ROOM-02` (`/rooms`); tautan header `Kamar`, `Masuk`, `Daftar`, `Reservasi Saya`, `Panel Admin`, `Keluar` → `FR-AUTH-01..03`, `FR-BOOK-03` |
| `/register`, `/login` | `Tampilkan/Sembunyikan kata sandi` (aksesibilitas form), `Buat Akun` → `FR-AUTH-01`, `Masuk` → `FR-AUTH-02` |
| `/rooms` | Chip `Kamar {nomor}` + CTA `Pesan Kamar {nomor}` (disembunyikan untuk Admin, redirect login dengan `?next=` untuk Visitor) → `FR-ROOM-02`, `FR-BOOK-01` |
| `/booking/new` | Stepper `-`/`+` jumlah tamu (BR-02), `Buat Reservasi` → `FR-BOOK-01` |
| `/bookings` | Filter status + paginasi `Sebelumnya`/`Berikutnya`, tautan `Detail` → `FR-BOOK-03`, `FR-BOOK-02` |
| `/bookings/[id]` | `Kirim pembayaran` (kontekstual UNPAID/REJECTED) → `FR-PAY-01`; `Pratinjau bukti` / `Lihat bukti pembayaran` → `FR-PAY-01`; `Batalkan reservasi` + dialog konfirmasi (menyebut `"Pengembalian dana tidak diproses oleh sistem."` untuk `CONFIRMED`) → `FR-BOOK-04`; tombol rating 1–5 + `Kirim ulasan` (kontekstual `CHECKED_OUT` tanpa review) → `FR-REVIEW-01`; `Check-in`/`Check-out` kontekstual untuk Admin → `FR-CHECKIN-01`, `FR-CHECKOUT-01` |
| `/admin` | Tautan ringkasan terfilter (`/admin/bookings?status=...`, `/admin/payments?status=PENDING_VERIFICATION`, `/admin/rooms?status=...`) + daftar `Perlu tindakan` → `FR-REPORT-01` |
| `/admin/users` | `Aktifkan` / `Nonaktifkan` (+ `ConfirmDialog`) + paginasi → `FR-USER-01`, `FR-USER-02` |
| `/admin/room-types` | `Tambah tipe kamar`, `Ubah`, `Hapus` (+ `ConfirmDialog`) → `FR-ROOMTYPE-01`, `FR-ROOMTYPE-02` |
| `/admin/rooms` | Filter kondisi, dropdown `Ubah status cepat kamar ...`, `Tambah kamar`, `Ubah`, `Hapus` (+ `ConfirmDialog`) → `FR-ROOM-01` |
| `/admin/bookings` | Filter pencarian/status, `Check-in` (pada `CONFIRMED` + alasan bila ditolak), `Check-out` (pada `CHECKED_IN`), `Detail` (drawer) + paginasi → `FR-BOOK-02`, `FR-CHECKIN-01`, `FR-CHECKOUT-01` |
| `/admin/payments` | Filter status (`PENDING_VERIFICATION` default s.d. `ALL`), `Pratinjau bukti` (drawer), `Setujui`, `Tolak` (+ `ConfirmDialog`) + paginasi → `FR-PAY-02` |

| Aspek aksesibilitas & UI | Bukti |
|---|---|
| Loading | `LoadingState` memakai `role="status" aria-live="polite"` dan bar skeleton statis tanpa animasi loop |
| Empty | `EmptyState` pada katalog, kamar tersedia, riwayat (dengan CTA `Cari kamar`), daftar perlu tindakan, daftar reservasi, antrean pembayaran |
| Error | `ErrorState` (`role="alert"` + `Coba lagi`), validasi `onBlur` + error per-field inside drawer & form |
| Status & ikon | `StatusBadge` selalu memadukan warna lembut, ikon lucide 14px stroke 1.5, dan teks Bahasa Indonesia |
| Keyboard & sentuh | `:focus-visible` global 2px navy, `ConfirmDialog` memfokus konfirmasi & Escape, kontrol minimal `min-h-11` (44px) |
| Format | `formatIDR` memakai `Intl.NumberFormat("id-ID")`, tanggal memakai `Intl.DateTimeFormat("id-ID")` zona `Asia/Jakarta` |

## 8. Gate yang tidak dapat dijalankan

- Docker CLI tidak tersedia, sehingga `docker-compose.yml` tidak dijalankan. File tetap dibuat dan strukturnya diperiksa; seluruh verifikasi di atas memakai PostgreSQL lokal dan Uvicorn langsung.
- Tidak ada pengujian pada Safari/Firefox; hanya Chrome yang tersedia. Klaim kompatibilitas dibatasi pada peramban modern desktop/mobile menurut desain responsif, bukan hasil uji lintas-peramban.
