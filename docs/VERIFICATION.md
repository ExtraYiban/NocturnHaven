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
Running upgrade 0001_initial -> 0002_proof_history, Riwayat bukti pembayaran dan alasan penolakan (deviasi aditif).
Seed selesai: Admin=admin@nocturnhaven.com, Guest=tamu@nocturnhaven.com, tipe=3, kamar=12, booking=5.
```

Tipe kamar seed: `Standard`, `Deluxe`, `Suite` (sesuai SRS Bagian 1.5 dan brief). Migrasi `0001_initial` menambah dua kolom aditif `bookings.checked_in_at` dan `bookings.checked_out_at` serta indeks availability; `0002_proof_history` menambah `payments.rejection_reason` dan tabel `payment_proofs` (T-11).

## 3. Backend: unit + integrasi + konkurensi + performa

```bash
cd backend
DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432' \
TEST_DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven_test?host=/tmp/opencode&port=55432' \
PYTHONPATH=. .venv/bin/python -m pytest -s
```

Hasil akhir:

```text
AUDIT-PERF katalog beranda: 0.011s
AUDIT-PERF availability: 0.020s
AUDIT-PERF daftar booking: 0.043s
64 passed, 1 warning in 10.22s
```

Pengukuran HTTP langsung terhadap `next start` + `uvicorn` pada data seed:
- `GET /` (beranda SSR + `cachedRoomTypes`): `200`, `0.029s`
- `GET /rooms?check_in=2026-12-01&check_out=2026-12-03&guests=2`: `200`, `0.025s`
- `GET /api/v1/availability?...` (melalui rewrite Next.js): `200`, `0.022s`

Warning tunggal berasal dari Starlette/FastAPI TestClient yang menyarankan `httpx2`; tidak berasal dari logika aplikasi dan tidak menggagalkan test.

Cakupan otomatis:

- `tests/unit`: BR-01…BR-04, state machine Booking, aturan pembayaran dan review, value object, LSP kontrak state/rule/repository, polimorfisme `Guest`/`Admin`, serta kontrak `PaymentVerifier`.
- `tests/integration/test_acceptance.py`: AC-01…AC-11, FR-USER-01/02 (termasuk pencabutan token langsung saat dinonaktifkan), penghapusan kamar ditolak saat punya booking (D-13), filter `status=ALL` pada `/admin/payments`, antrean `GET /admin/bookings/needing-action`, lokalisasi pesan `fields` validasi (NFR-USE-02), konkurensi double booking dengan 6 thread paralel pada PostgreSQL nyata, audit performa 200 kamar + 2.000 booking, `test_riwayat_bukti_dan_alasan_penolakan` (tolak → submit ulang → dua entri bukti, alasan terhapus), dan `test_laporan_grafik_dan_distribusi_tipe` (deret 7/30/90 hari, `days` invalid ditolak, distribusi per tipe kamar).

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
▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully in 501ms
✓ Running TypeScript ... Finished TypeScript in 2.0s
✓ Generating static pages using 15 workers (5/5) in 304ms
```

Rute yang dibangun: `/`, `/admin`, `/admin/bookings`, `/admin/payments`, `/admin/reports`, `/admin/room-types`, `/admin/rooms`, `/admin/users`, `/booking/new`, `/bookings`, `/bookings/[id]`, `/login`, `/register`, `/room-types/[id]`, `/rooms`, plus `Proxy (Middleware)`.

## 5. Frontend: e2e melalui antarmuka

```bash
cd frontend
DATABASE_URL='postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432' \
PYTHON_BIN=/home/zak/Work/nocturnhaven/backend/.venv/bin/python npm run test:e2e
```

Hasil akhir (server Next.js development dihentikan lebih dulu agar Playwright tidak memakai bundle stale):

```text
Running 6 tests using 1 worker

✓ 1 [chromium] › e2e/acceptance.spec.ts:29:1 › AC-11: registrasi sampai review melalui antarmuka (7.5s)
✓ 2 [chromium] › e2e/acceptance.spec.ts:110:1 › AC-09: Guest tidak dapat mengakses halaman Admin (1.2s)
✓ 3 [chromium] › e2e/acceptance.spec.ts:116:1 › NFR-USE-01: Visitor lanjut ke reservasi setelah masuk (1.1s)
✓ 4 [chromium] › e2e/acceptance.spec.ts:132:1 › D-09 & Admin UX: dialog batal CONFIRMED, dropdown kamar cepat, filter pembayaran, perlu tindakan (3.9s)
✓ 5 [chromium] › e2e/acceptance.spec.ts:163:1 › Paket inti: dasbor, laporan CSV, palet ⌘K, dan detail tipe kamar (2.8s)
✓ 6 [chromium] › e2e/acceptance.spec.ts:195:1 › Detail pembayaran: alasan tolak dan riwayat bukti melalui UI (4.4s)

6 passed (24.5s)
```

Skenario 5 memverifikasi KPI/reservasi terbaru/kondisi kamar/akses cepat, navigasi ⌘K lewat palet, pergantian rentang 30 hari, unduhan CSV nyata (`laporan-nocturn-haven-30-hari.csv`), sortasi katalog, dan halaman detail tipe kamar. Skenario 6 memverifikasi tolak dengan alasan → tampil pada tamu → kirim ulang → dua entri riwayat bukti dan alasan terhapus.

## 6. Kontrak error seragam

Semua handler di `backend/app/main.py` menghasilkan:

```json
{"error": {"code": "VALIDATION_ERROR", "message": "Beberapa input tidak valid. Periksa kembali formulir Anda.", "fields": [{"field": "check_out_date", "message": "Tanggal check-out harus setelah tanggal check-in"}]}}
```

Kode yang dipakai: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `BUSINESS_RULE_VIOLATION`, `DOMAIN_ERROR`, `HTTP_ERROR`, `INTERNAL_ERROR`. Pesan validasi bawaan Pydantic/FastAPI juga diterjemahkan lewat `localized_validation_message()`.

## 7. Audit UX, tombol per layar, dan aksesibilitas

| Layar | Tombol / aksi & kaitan SRS |
|---|---|
| `/` | `Lihat kamar tersedia` → `FR-ROOM-02` (`/rooms`); urutkan (Rekomendasi/Harga/Kapasitas) + filter kapasitas, `Lihat detail tipe kamar` → `/room-types/[id]`; tautan header `Kamar`, `Masuk`, `Daftar`, `Reservasi Saya`, `Panel Admin`, `Keluar` → `FR-AUTH-01..03`, `FR-BOOK-03` |
| `/room-types/[id]` | Detail kapasitas, harga, deskripsi; CTA `Cari kamar tersedia` membawa parameter tanggal dan kapasitas ke `/rooms` → `FR-ROOM-02`; 404 bila tipe tidak ditemukan |
| `/register`, `/login` | `Tampilkan/Sembunyikan kata sandi` (aksesibilitas form), `Buat Akun` → `FR-AUTH-01`, `Masuk` → `FR-AUTH-02` |
| `/rooms` | Chip `Kamar {nomor}` + CTA `Pesan Kamar {nomor}` (disembunyikan untuk Admin, redirect login dengan `?next=` untuk Visitor) → `FR-ROOM-02`, `FR-BOOK-01` |
| `/booking/new` | Stepper `-`/`+` jumlah tamu (BR-02), `Buat Reservasi` → `FR-BOOK-01` |
| `/bookings` | Filter status + paginasi `Sebelumnya`/`Berikutnya`, tautan `Detail` → `FR-BOOK-03`, `FR-BOOK-02` |
| `/bookings/[id]` | `Kirim pembayaran` (kontekstual UNPAID/REJECTED) → `FR-PAY-01`; `Pratinjau bukti` / `Lihat bukti pembayaran` → `FR-PAY-01`; `Batalkan reservasi` + dialog konfirmasi (menyebut `"Pengembalian dana tidak diproses oleh sistem."` untuk `CONFIRMED`) → `FR-BOOK-04`; tombol rating 1–5 + `Kirim ulasan` (kontekstual `CHECKED_OUT` tanpa review) → `FR-REVIEW-01`; alasan Admin saat `REJECTED` dan `Riwayat bukti pembayaran` dengan penanda bukti aktif → `FR-PAY-01`; `Check-in`/`Check-out` kontekstual untuk Admin → `FR-CHECKIN-01`, `FR-CHECKOUT-01` |
| `/admin` | Empat KPI (reservasi aktif, verifikasi, pendapatan, kamar perlu tindakan), reservasi terbaru, kartu kondisi kamar, akses cepat, tautan ringkasan terfilter (`/admin/bookings?status=...`, `/admin/payments?status=PENDING_VERIFICATION`, `/admin/rooms?status=...`) + daftar `Perlu tindakan` → `FR-REPORT-01`; breadcrumb dan tombol `Cari halaman` (⌘K) |
| `/admin/reports` | Pilihan 7/30/90 hari, grafik SVG reservasi + pendapatan terverifikasi, distribusi tipe kamar, tabel data harian, `Ekspor CSV` (Blob, nama `laporan-nocturn-haven-{days}-hari.csv`) → `FR-REPORT-01`, T-12 |
| `/admin/users` | `Aktifkan` / `Nonaktifkan` (+ `ConfirmDialog`) + paginasi → `FR-USER-01`, `FR-USER-02` |
| `/admin/room-types` | `Tambah tipe kamar`, `Ubah`, `Hapus` (+ `ConfirmDialog`) → `FR-ROOMTYPE-01`, `FR-ROOMTYPE-02` |
| `/admin/rooms` | Filter kondisi, dropdown `Ubah status cepat kamar ...`, `Tambah kamar`, `Ubah`, `Hapus` (+ `ConfirmDialog`) → `FR-ROOM-01` |
| `/admin/bookings` | Filter pencarian/status, `Check-in` (pada `CONFIRMED` + alasan bila ditolak), `Check-out` (pada `CHECKED_IN`), `Detail` (drawer) + paginasi → `FR-BOOK-02`, `FR-CHECKIN-01`, `FR-CHECKOUT-01` |
| `/admin/payments` | Filter status (`PENDING_VERIFICATION` default s.d. `ALL`), `Pratinjau bukti` (drawer dengan riwayat bukti + alasan tolak terakhir), `Setujui`, `Tolak` (drawer alasan wajib) + paginasi → `FR-PAY-02`; toast sukses/gagal, tanpa dropdown notifikasi |

| Aspek aksesibilitas & UI | Bukti |
|---|---|
| Loading | `LoadingState` memakai `role="status" aria-live="polite"` dan bar skeleton statis tanpa animasi loop |
| Empty | `EmptyState` pada katalog, kamar tersedia, riwayat (dengan CTA `Cari kamar`), daftar perlu tindakan, daftar reservasi, antrean pembayaran |
| Error | `ErrorState` (`role="alert"` + `Coba lagi`), validasi `onBlur` + error per-field inside drawer & form |
| Status & ikon | `StatusBadge` selalu memadukan warna lembut, ikon lucide 14px stroke 1.5, dan teks Bahasa Indonesia |
| Keyboard & sentuh | `:focus-visible` global 3px emas tua, `ConfirmDialog` memfokus konfirmasi & Escape, palet ⌘K memfokus input, ArrowUp/ArrowDown/Enter/Escape dan Tab terjebak di dialog, toast punya tombol tutup ber-`aria-label`, target sentuh minimal 48px, ukuran font akar 18px dan teks kecil ≥15,75px (T-16) |
| Umpan balik aksi | Toast `role="status"`/`role="alert"` + `aria-live` hanya dipicu aksi (CRUD, verifikasi, ekspor); tidak ada dropdown notifikasi (T-13) |
| Grafik & ekspor | SVG ber-`role="img"` dengan `<title>`/`<desc>` berisi data harian, tabel-data alternatif di dalam `<details>`, CSV diunduh lewat `Blob` ber-UTF-8 BOM |
| Format | `formatIDR` memakai `Intl.NumberFormat("id-ID")`, tanggal memakai `Intl.DateTimeFormat("id-ID")` zona `Asia/Jakarta` |

## 8. Redesign Aurelia Grand + shadcn/ui, keterbacaan, dan lambang Royal Rooster (T-14/T-15/T-16/T-17/T-18)

Gate dijalankan ulang setelah redesign, perubahan keterbacaan, dan penambahan lambang; database dikembalikan ke seed sebelum e2e, backend dan server Next.js development dihentikan lebih dulu:

```text
npm run lint            → 0 error, 0 warning
npx tsc --noEmit        → 0 error
npm run build           → compiled successfully, 15 rute + Proxy + /icon.svg
npm run test:e2e        → 6 passed (40.6s)
pytest -q               → 64 passed, 1 deprecation warning (httpx/starlette)
```

Pemeriksaan tambahan (spesifikasi sementara, dihapus setelah dijalankan):

- **Responsivitas:** `/`, `/login`, `/register`, `/room-types/1`, dan `/rooms` pada 1440/1024/768/390px; tujuh halaman Admin setelah login pada 1440/768/390px — `h1` terlihat dan `scrollWidth - innerWidth <= 2px` pada semua kombinasi. Setelah lambang ditambahkan, lima halaman publik diuji ulang pada 1440/768/390px, demikian pula menu seluler, footer, halaman reservasi, dan panel Admin; header serta kartu auth memakai lambang ikon saja di layar sempit agar tidak meluap. Navigasi Admin diberi `min-w-0` agar gulir horizontal tidak melebarkan halaman.
- **Token terhitung:** `html` = 18px, `body` = Warm Ivory `rgb(247, 244, 237)` dengan teks 18px Charcoal `rgb(34, 35, 33)`, font isi `Inter`, font judul `Playfair Display`, CTA = Muted Gold `rgb(180, 154, 101)` setinggi ≥48px, input ≥48px dengan font 18px, label kecil ≥15,75px, dan outline fokus 3px.
- **Konsol:** peringatan Next.js tentang LCP `loading="eager"` dan atribut `data-scroll-behavior="smooth"` sudah ditangani; tidak ada galat browser pada enam skenario e2e.
- **Lambang (spesifikasi sementara, dihapus setelah dijalankan):** enam lapis animasi pada header (`nh-feather`, `nh-head`, `nh-shimmer`, `nh-orbit`, `nh-batik`, `nh-sheen`) memiliki `animation-name` aktif dan `animation-iteration-count: infinite`; tiga bulu memakai delay berbeda. `Animation.currentTime` pada bulu header terus bertambah setelah navigasi klien, jadi animasi tidak direset oleh route. Semua instance `.nh-rooster` ber-`data-animated="true"`; bagian dekoratif ber-`aria-hidden="true"`. Dengan `reducedMotion: reduce`, animasi menjadi `none`, tirai transisi `visibility: hidden`, dan subtitle tetap terbaca. `/icon.svg` merespons 200 `image/svg+xml`. Menu seluler dan footer pada 390px tidak meluap.
- **Bahasa:** seluruh teks UI, label, placeholder, dan `aria-label` berbahasa Indonesia; `aria-label` breadcrumb Admin diubah dari `Breadcrumb` menjadi `Rute halaman`. T-18 menerjemahkan tampilan tipe kamar (`Standar`, `Mewah`, `Ruang Keluarga`, `Utama`, `Keluarga`) tanpa mengubah nilai API; `Hotel & Suites` menjadi `Hotel dan Kamar Mewah`, `Kamar & suite...` menjadi `Akomodasi yang dipilih dengan saksama`, dan `Rating` menjadi `Penilaian`. Identifier kode tetap Bahasa Inggris.
- **Fotografi:** seluruh gambar berasal dari `frontend/public/images/`; tidak ada permintaan ke host gambar eksternal saat runtime.

Teks dan selector yang dipakai e2e tetap persis (`Pendaftaran Akun Tamu Baru`, `Kamar tersedia`, `Konfirmasi reservasi`, `Cari kamar tersedia`, `Lihat detail tipe kamar`, `Masuk`, `Buat Akun`, `Keluar`, `Buat Reservasi`, `Kirim pembayaran`, `Setujui`, `Tolak`, `Simpan perubahan`, `Check-in`, `Check-out`, `Kirim ulasan`, `Batalkan reservasi`, `Ekspor CSV`, dan lain-lain), demikian pula `input[name="password"]`, `select#status`, `input[type="file"]`, dan struktur `tbody tr` / `article` / `ol li`.

## 9. Pemisahan CTA, alur berlangkah, dan latensi yang dirasakan (T-19/T-20/T-21)

Gate dijalankan ulang setelah perubahan navigasi, penambahan lima rute reservasi berlangkah, perbaikan tirai/form auth, dan penguatan animasi lambang. Database di-reset ke seed sebelum e2e; port backend 8000 dipakai server lain sehingga e2e memakai `BACKEND_PORT=8001` dan `BACKEND_ORIGIN=http://127.0.0.1:8001` (konfigurasi kini mendukung keduanya).

```text
npm run lint            → 0 error, 0 warning
npx tsc --noEmit        → 0 error
npm run build           → compiled successfully, 22 entri rute (termasuk /icon.svg) + Proxy
npm run test:e2e        → 6 passed (35.9s), tanpa peringatan LCP
pytest -q               → 64 passed, 1 deprecation warning (httpx/starlette)
```

Selama e2e, dev server Next sesekali mencatat `destination stream errored while writing data`; tidak ada test yang gagal dan pesan itu tidak muncul pada `next build`.

Pemeriksaan tambahan (spesifikasi sementara, dihapus setelah dijalankan):

- **Peta CTA:** `Kamar`/`Lihat kamar` → `/rooms`; `Pesan kamar` dan `Rencanakan menginap` → `/booking`; `Reservasi saya` → `/bookings`; `Ubah pencarian` → `/#reservasi`; `Ubah tanggal` → `/booking?...`; `Pesan Kamar {n}` → `/booking/new`. Tidak ada `href="#"` atau CTA tanpa tujuan.
- **Alur baru:** tiga pemeriksaan sementara lolos (14,3 s). Dengan akun Guest demo, alur `/booking` → `guest-details` → `review` → `payment` → `confirmation` → `/bookings/{id}#pembayaran` berhasil; kamar dan harga diambil dari `/availability`, identitas dari `/auth/me`, reservasi dibuat sekali lewat `POST /bookings`, dan konfirmasi menampilkan Booking dari API. Konfirmasi menggantikan langkah bayar pada riwayat peramban sehingga tombol kembali tidak mengirim POST kedua. Query URL menjaga tanggal/tamu/kamar saat tombol kembali atau langkah lain diklik. Rute legacy `/booking/new` dan `/bookings/[id]` tetap dipakai enam skenario e2e.
- **Tanggal:** `/booking?check_in=...` tanpa `check_out` menghasilkan `check_out` dua hari setelah `check_in`, bukan tanggal default yang bisa mendahului `check_in`. Nilai tanggal tidak valid ditolak sebelum dipakai.
- **Responsivitas:** kelima halaman alur baru diuji pada 1440/1024/768/390px; `h1` terlihat dan `scrollWidth - innerWidth <= 2px` pada semua kombinasi.
- **Animasi:** `animationName` pada `.nh-rooster__emblem` = `nh-emblem-breathe` dan pada bulu = `nh-feather-rise`, keduanya `infinite`; hover pada lambang yang terlihat mengubah durasi bulu menjadi `2,4 s`. Dengan `reducedMotion: reduce`, keduanya menjadi `none` dan tirai ber-`visibility: hidden`. Gerakan mencakup jengger, ekor, head tilt, kilau, dan “napas” lambang; hover mempercepat siklus tanpa menjadi syarat animasi pertama.
- **Auth:** tirai hanya 150 ms sekali saat aplikasi dimuat dan tidak dibuat ulang per `pathname`; halaman login/register tidak lagi menunggu `currentUser()` dari server; `router.refresh()` ganda dihapus; permintaan backend punya timeout 3 s (server) / 10 s (client); foto auth tetap `eager` dengan `sizes` dibatasi sehingga peringatan LCP tidak muncul.

Teks dan selector e2e tetap persis, termasuk `Masuk`, `Buat Akun`, `Pendaftaran Akun Tamu Baru`, `Kamar tersedia`, `/^Pesan Kamar \d+/`, `Konfirmasi reservasi`, `Buat Reservasi`, `input[name="password"]`, `input[type="file"]`, `Kirim pembayaran`, `Menunggu verifikasi Admin`, `Setujui`, `Pembayaran berhasil diverifikasi.`, `Setujui`/`Tolak`, `Alasan penolakan`, `Ekspor CSV`, dan `/login?next=`.

## 10. Gate 1 SRS 3.0: core loop dan anti-redundansi CTA (T-22 s.d. T-26)

Gate dijalankan ulang setelah penomoran BR diselaraskan dengan SRS 3.0, BR-12 diperluas ke `PENDING_PAYMENT`, `/rooms/[id]` dan alias `/my-bookings` ditambahkan, CTA header/footer diturunkan ke secondary, daftar reservasi mendapat aksi per status, dan error `check_in` dirender. Database di-reset ke seed sebelum rangkaian e2e; `next dev` lama dihentikan lebih dulu agar Playwright tidak memakai bundle stale. Port 8000 dipakai server lain, sehingga e2e memakai `BACKEND_PORT=8001` dan `BACKEND_ORIGIN=http://127.0.0.1:8001`.

```text
npm run lint            → 0 error, 0 warning
npx tsc --noEmit        → 0 error (dari pohon .next yang dibersihkan)
npm run build           → compiled successfully, 25 entri rute + Proxy (termasuk /rooms/[id], /my-bookings, /my-bookings/[id])
pytest                  → 66 passed, 1 deprecation warning (httpx/starlette) in 11.41s
npm run test:e2e        → 6 passed (46.6s)
spesifikasi sementara   → 4 passed (16.2s), dihapus setelah dijalankan
```

Pemeriksaan tambahan (spesifikasi Playwright sementara, sudah dihapus):

- **Satu primary CTA:** pada 1440×900, jumlah elemen `a`/`button` yang terlihat di viewport dengan latar Muted Gold maksimal satu di `/` (submit pencarian) dan `/rooms` setelah satu kamar dipilih (CTA `Pesan Kamar {n}`). CTA `Pesan kamar` di header/footer kini secondary, dan tidak ditampilkan untuk Admin; tidak ada `pageerror` pada halaman yang dikunjungi.
- **Sitemap:** `/rooms/1` menampilkan `Lanjut Reservasi` ke `/booking/new`; `/room-types/1` tetap menampilkan `Cari kamar tersedia` untuk e2e legacy; `/my-bookings` mengarah ke `/login?next=%2Fmy-bookings` dan kembali ke alias setelah masuk. `/rooms/[id]` juga diuji pada 390px tanpa gulir horizontal.
- **Aksi dinamis:** reservasi baru dengan Payment `UNPAID` memunculkan `Bayar Sekarang` di `/my-bookings` menuju `/bookings/{id}#pembayaran`; baris `CONFIRMED` tidak menampilkan aksi bayar. Tombol `Detail` tetap ada. `Cetak Invoice` sengaja tidak ditambahkan karena invoice masuk Gate 3.
- **Empty/error:** halaman sementara merender `SearchForm` dengan `check_in` kosong dan membuktikan `role="alert"` berisi `Pilih tanggal masuk` benar-benar tampil; halaman sementara dan `test-results/` dihapus setelah uji. Empty/error state lain tetap seperti bagian 7–9.
- **BR-12:** unit dan integrasi baru membuktikan pembatalan `PENDING_PAYMENT` pada hari check-in ditolak 409, sedangkan batas H-1 masih diizinkan; tidak ada 500 pada alur registrasi sampai review.

Sama seperti bagian 9, `next dev` sesekali mencatat `destination stream errored while writing data`; tidak ada test yang gagal dan pesan itu tidak muncul pada `next build`. Teks dan selector e2e tetap persis, termasuk `Masuk`, `Buat Akun`, `Pendaftaran Akun Tamu Baru`, `Kamar tersedia`, `/^Pesan Kamar \d+/`, `Konfirmasi reservasi`, `Buat Reservasi`, `input[name="password"]`, `input[type="file"]`, `Kirim pembayaran`, `Menunggu verifikasi Admin`, `Setujui`, `Pembayaran berhasil diverifikasi.`, `Status kamar 203 berhasil diubah menjadi Bersih.`, `Ubah kamar ${roomNumber}`, `select#status`, `Simpan perubahan`, `Kamar berhasil diperbarui.`, `Check-in`, `Check-out`, `Bagikan pengalaman menginap`, rating `4`, `Komentar (opsional)`, `Kirim ulasan`, `Riwayat bukti pembayaran`, `Alasan penolakan`, `Ya, tolak pembayaran`, `Pembayaran ditolak.`, `Ekspor CSV`, `laporan-nocturn-haven-30-hari.csv`, dan `/login?next=`.

## 11. Gate yang tidak dapat dijalankan

- Docker CLI tidak tersedia, sehingga `docker-compose.yml` tidak dijalankan. File tetap dibuat dan strukturnya diperiksa; seluruh verifikasi di atas memakai PostgreSQL lokal dan Uvicorn langsung.
- Tidak ada pengujian pada Safari/Firefox; hanya Chrome yang tersedia. Klaim kompatibilitas dibatasi pada peramban modern desktop/mobile menurut desain responsif, bukan hasil uji lintas-peramban.
