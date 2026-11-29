# Verifikasi implementasi

Dokumen ini mencatat perintah yang benar-benar dijalankan dan hasilnya. Tidak ada hasil yang diperkirakan atau klaim untuk test yang tidak dijalankan.

## 1. Environment

| Item | Nilai / catatan |
|---|---|
| Backend | FastAPI, SQLAlchemy 2.0 typed, Alembic, Pydantic v2, argon2-cffi, PyJWT, pytest |
| Runtime Python | 3.14.4 pada environment ini (SRS menargetkan 3.12; deviasi T-08 dicatat di `docs/DECISIONS.md`) |
| PostgreSQL | Server lokal socket `/tmp/opencode`, port `55432`; database `nocturnhaven` dan `nocturnhaven_test` |
| Frontend | Next.js 16.4.6 App Router, React 19, TypeScript strict, Tailwind 4, RHF + Zod, TanStack Query, react-day-picker, lucide-react, `next/font` |
| Browser e2e | Google Chrome yang tersedia (`channel: "chrome"`), Playwright 1.65.1; tidak mengunduh browser tambahan (T-09) |
| Docker | CLI tidak tersedia; `docker-compose.yml` hanya diperiksa secara struktural, tidak dijalankan (T-08) |
| Kredensial seed | Admin `admin@aurumhotel.com` / `Admin1234`, Guest `tamu@aurumhotel.com` / `Tamu1234` |

## 2. Migrasi dan seed

```bash
cd backend
export DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432'
export PYTHONPATH=.
python -m alembic downgrade base
python -m alembic upgrade head
python scripts/seed.py
```

Hasil:

```text
Running downgrade 0001_initial -> , Skema awal sesuai Lampiran A SRS (+ checked_in_at / checked_out_at).
Running upgrade  -> 0001_initial, Skema awal sesuai Lampiran A SRS (+ checked_in_at / checked_out_at).
Seed selesai: Admin=admin@aurumhotel.com, Guest=tamu@aurumhotel.com, tipe=3, kamar=12, booking=5.
```

Migrasi menambah dua kolom aditif `bookings.checked_in_at` dan `bookings.checked_out_at` serta indeks availability sesuai keputusan D-01…D-15.

## 3. Backend: unit + integrasi + konkurensi + performa

```bash
cd backend
DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432' \
TEST_DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven_test?host=/tmp/opencode&port=55432' \
PYTHONPATH=. /tmp/opencode/hms-venv/bin/python -m pytest -s
```

Hasil akhir:

```text
AUDIT-PERF availability: 0.120s
AUDIT-PERF daftar booking: 0.040s
59 passed, 1 warning in 6.92s
```

Warning tunggal berasal dari Starlette/FastAPI TestClient yang menyarankan `httpx2`; tidak berasal dari logika aplikasi dan tidak menggagalkan test.

Cakupan otomatis:

- `tests/unit`: BR-01…BR-04, state machine Booking, aturan pembayaran dan review, value object, LSP kontrak state/rule/repository.
- `tests/integration/test_acceptance.py`: AC-01…AC-11, FR-USER-01/02, konkurensi double booking dengan dua thread pada PostgreSQL nyata, audit performa 200 kamar + 2.000 booking.
- `test_konkurensi_double_booking_dicegah`: dua request bersamaan pada kamar dan tanggal sama; hanya satu yang `201`, yang lain ditolak oleh kunci baris/validasi overlap.
- `test_audit_performa_200_kamar_2000_booking`: availability 0,120s dan daftar booking Admin 0,040s, keduanya di bawah target 2 detik (NFR-PERF-01).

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
✓ Compiled successfully in 1122ms
✓ Running TypeScript ... Finished TypeScript in 3.3s
✓ Generating static pages using 15 workers (5/5)
```

Rute yang dibangun: `/`, `/admin`, `/admin/bookings`, `/admin/payments`, `/admin/room-types`, `/admin/rooms`, `/admin/users`, `/booking/new`, `/bookings`, `/bookings/[id]`, `/login`, `/register`, `/rooms`, plus `Proxy (Middleware)`.

Catatan Next.js 16 yang dipatuhi: `proxy.ts` menggantikan `middleware.ts`, `params`/`searchParams` bertipe Promise, `useSearchParams` dibungkus Suspense, dan agen Next membaca dokumen di `node_modules/next/dist/docs/` sebelum perubahan kode.

## 5. Frontend: e2e through the UI

```bash
cd frontend
npm run test:e2e
```

Konfigurasi `playwright.config.ts` menyalakan Uvicorn dan `next dev` otomatis dengan database pengembangan yang sudah di-seed.

Hasil akhir:

```text
Running 3 tests using 1 worker

✓ 1 [chromium] e2e/acceptance.spec.ts:29:1 AC-11: registrasi sampai review melalui antarmuka (6.2s)
✓ 2 [chromium] e2e/acceptance.spec.ts:110:1 AC-09: Guest tidak dapat mengakses halaman Admin (1.0s)
✓ 3 [chromium] e2e/acceptance.spec.ts:116:1 NFR-USE-01: Visitor lanjut ke reservasi setelah login (911ms)

3 passed (10.8s)
```

Alur AC-11 yang diklik satu per satu di browser:

1. `/register` → isi form → `Buat Akun` → `/login?registered=1` dengan email terisi dan tanpa cookie sesi.
2. Login Guest → `/rooms` dengan tanggal dan jumlah tamu di URL → pilih chip kamar → `Pesan Kamar {nomor}`.
3. `/booking/new` → periksa ringkasan dan total → `Buat Reservasi`.
4. Detail Booking → unggah bukti → `Kirim pembayaran` → status `Menunggu verifikasi Admin`.
5. Logout → login Admin → `/admin/payments` → `Setujui` untuk reservasi tersebut.
6. `/admin/rooms` → ubah kamar yang bersangkutan kembali ke `CLEAN` setelah check-out seed.
7. `/admin/bookings` → `Check-in` lalu `Check-out` pada reservasi yang sama.
8. Logout → login sebagai Guest pendaftar → `/bookings/{id}` → pilih rating 4 → isi komentar → `Kirim ulasan` → pesan sukses dan kartu `Ulasan Anda` muncul.

Perbaikan yang ditemukan karena e2e: pesan sukses ulasan awalnya hilang saat query di-invalidate dan form unmount. Pesan dipindahkan ke kartu `Ulasan Anda` yang tetap terpasang; e2e lalu hijau.

## 6. Kontrak error seragam

Semua handler di `backend/app/main.py` menghasilkan:

```json
{"error": {"code": "VALIDATION_ERROR", "message": "Beberapa input tidak valid. Periksa kembali formulir Anda.", "fields": [{"field": "check_out_date", "message": "Tanggal check-out harus setelah tanggal check-in"}]}}
```

Kode yang dipakai: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `BUSINESS_RULE_VIOLATION`, `DOMAIN_ERROR`, `HTTP_ERROR`, `INTERNAL_ERROR`. Frontend membaca `message` untuk `aria-live`/`role="alert"` dan `fields` untuk error per-field RHF. Semua pesan berbahasa Indonesia.

## 7. Audit UX dan aksesibilitas

| Aspek | Bukti |
|---|---|
| Loading | `LoadingState` memakai `role="status" aria-live="polite"` pada setiap halaman query |
| Empty | `EmptyState` pada katalog, kamar tersedia, riwayat, daftar reservasi, antrean pembayaran, dan laporan kosong |
| Error | `ErrorState` memakai `role="alert"` dan tombol `Coba lagi`; validasi field memakai pesan dari API/Zod |
| Sukses | Banner registrasi, pesan CRUD Admin, verifikasi pembayaran, check-in/out, dan review memakai teks hijau `text-success` dengan `role="status"` atau `aria-live` |
| Keyboard | `:focus-visible` global 2px navy + offset 2px; `ConfirmDialog` memfokus tombol konfirmasi; drawer/dialog ditutup dengan Escape; toggle password memiliki `aria-label` |
| Target sentuh | Kontrol dan tombol memakai `min-h-11` (44px) atau `min-h-12` (48px); chip kamar dan rating 44px |
| Format | `formatIDR` memakai `Intl.NumberFormat("id-ID")`, tanggal memakai `Intl.DateTimeFormat("id-ID")` dengan zona `Asia/Jakarta` |
| Responsif | Sidebar Admin berubah menjadi navigasi horizontal pada layar sempit; tabel memakai `overflow-x-auto`; grid akan-formasi dan kartu memakai breakpoint `sm`/`lg` |
| Tombol mati | Aksi yang tidak diizinkan dinonaktifkan dan disertai alasan (mis. `Check-in` menampilkan alasan pada baris Admin); tambah kamar dinonaktifkan sampai tipe kamar tersedia |
| Unslop akhir | Audit kode + tangkapan layar `/register`, `/rooms`, `/admin/bookings`: tidak ada gradien hue, glow, emoji, blob, animasi loop, ikon campuran, atau copy generik; detail perbaikan di `docs/DESIGN.md` |

## 8. Gate yang tidak dapat dijalankan

- Docker CLI tidak tersedia, sehingga `docker-compose.yml` tidak dijalankan. File tetap dibuat dan strukturnya diperiksa; seluruh verifikasi di atas memakai PostgreSQL lokal dan Uvicorn langsung.
- Tidak ada pengujian pada Safari/Firefox; hanya Chrome yang tersedia. Klaim kompatibilitas dibatasi pada peramban modern desktop/mobile menurut desain responsif, bukan hasil uji lintas-peramban.

## 9. Riwayat commit per fase

```text
3ab2283 Fase 0: SRS, keputusan, kerangka repo dan compose
1836452 Fase 1: domain OOP, state/rule/payment method dan unit test
3530b72 Fase 2: infrastruktur, services, API, migrasi, seed dan integration test
47db1c0 Perbaiki pelacakan frontend sebagai bagian repo utama
da5f5f5 Fase 3: frontend reservasi, admin dan kontrak pembayaran
aa91cdb Fase 4: dokumentasi traceability dan bukti OOP/SOLID
Fase 5: e2e Playwright, audit performa/UX dan pass unslop akhir (commit ini)
```

Pemetaan requirement ke bukti ada di `docs/TRACEABILITY.md`; bukti OOP/SOLID ada di `docs/OOP_SOLID.md`.
