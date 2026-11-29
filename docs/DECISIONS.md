# Keputusan Implementasi dan Pelengkap SRS

Dokumen ini menjadi sumber kebenaran kedua setelah `SRS-Hotel.md`. Semua keputusan di bawah **wajib** dipatuhi implementasi dan test. Tidak ada fitur di luar SRS yang ditambahkan.

## 1. Keputusan untuk area yang tidak tegas (dari brief)

| # | Keputusan | Dampak implementasi |
|---|---|---|
| D-01 | Admin tidak bisa registrasi; Admin hanya dibuat oleh `scripts/seed.py` dari `ADMIN_EMAIL` / `ADMIN_PASSWORD`; Admin tidak bisa dinonaktifkan; daftar pengguna FR-USER-01 hanya Guest. | Registrasi selalu membuat `Guest`. `Admin.deactivate()` menolak. `GET /admin/users` memfilter `role = GUEST`. |
| D-02 | BR-05: membuat Booking otomatis membuat Payment `UNPAID`, `amount = total_amount`, `method = UNSET`. | `BookingService.create()` membuat dua entitas dalam satu UnitOfWork. `UNSET` bukan metode yang bisa dipilih Guest. |
| D-03 | Total = `nights × price_per_night`, disimpan sebagai snapshot `bookings.total_amount`. Tanpa pajak/promo. | `Money` menghitung total; harga tidak diambil ulang saat pembayaran/verifikasi. |
| D-04 | `check_in_date >= today`; `check_out_date > check_in_date` (BR-01); interval `[in, out)`. | `DateRange` memvalidasi BR-01; overlap memakai `in < existing_out AND out > existing_in`. |
| D-05 | Pemblokir BR-04: `PENDING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`. `CANCELLED`/`CHECKED_OUT` tidak memblokir. `MAINTENANCE` tidak ditawarkan. `DIRTY` tetap bisa dipesan. | Query availability memakai daftar status pemblokir; filter kondisi kamar hanya `MAINTENANCE` yang dikecualikan. |
| D-06 | Cegah double booking: cek overlap + insert dalam satu transaksi dengan `SELECT ... FOR UPDATE` pada Room. | `BookingRepository.lock_by_id()` dipanggil sebelum `has_overlap()` di dalam UnitOfWork yang sama. |
| D-07 | Metode `BANK_TRANSFER`, `EWALLET`, `CASH`; bukti wajib untuk dua pertama; jpg/png/pdf maks 2 MB; nominal tidak diinput; instruksi dari konfigurasi. | `PaymentMethod.requires_proof`; validasi di `PaymentService`; `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `EWALLET_NAME`, `EWALLET_NUMBER` di settings. |
| D-08 | Setuju → Payment `VERIFIED` (`verified_at`, `verified_by`) + Booking `CONFIRMED`; tolak → Payment `REJECTED`, Booking tetap `PENDING_PAYMENT`; verifikasi Booking `CANCELLED` ditolak; antrean Admin tidak menampilkannya. | `Payment.verify()` melakukan dua perubahan dalam satu UoW; query antrean memfilter booking status `PENDING_PAYMENT`. |
| D-09 | Pembatalan sesuai state machine; tanpa refund; dialog Booking `CONFIRMED` menyebut "Pengembalian dana tidak diproses oleh sistem"; tanpa kedaluwarsa otomatis. | Teks dialog ada di UI; tidak ada job cron. |
| D-10 | Check-out membuat Room `DIRTY`; Admin mengembalikan ke `CLEAN` lewat pengelolaan kamar. | `Booking.check_out()` memanggil `room.mark_dirty()`; dropdown status kamar Admin tersedia. |
| D-11 | Review hanya Guest pemilik, Booking `CHECKED_OUT`, belum ada review; tampil hanya untuk penulisnya di detail Booking. | `ReviewRules` + `ReviewService`; tidak ada endpoint/halaman review publik. |
| D-12 | Laporan: jumlah Booking per status; jumlah dan total Payment `VERIFIED` pada Booking non-`CANCELLED`; jumlah Room per kondisi. | `ReportService.summary()` mengembalikan tiga blok tersebut. |
| D-13 | Hapus Room Type ditolak jika masih punya Room; hapus Room ditolak jika punya Booking; pesan alasan jelas. | Pemeriksaan di repository/service, `ConflictError` berbahasa Indonesia. |
| D-14 | Zona waktu `HOTEL_TIMEZONE` (default `Asia/Jakarta`) lewat abstraksi `Clock`. | Semua `now()`/`today()` berasal dari `Clock`; tidak ada `datetime.now()` di service. |
| D-15 | Registrasi tidak auto-login; sukses → `/login` dengan banner sukses + email terisi; password >= 8 char, huruf + angka; email lowercase unik; telepon wajib di form (format Indonesia), kolom DB nullable. | Zod schema + AuthService; cookie hanya diset endpoint login. |

## 2. Konflik brief vs SRS

Tidak ada konflik substansial antara brief dan SRS. Penyesuaian yang bersifat penegasan:

- SRS Lampiran A tidak memiliki `checked_in_at` / `checked_out_at`, tetapi FR-CHECKIN-01 dan FR-CHECKOUT-01 mewajibkan pencatatan waktu. Brief mengizinkan penambahan dua kolom ini; dicatat sebagai **deviasi aditif yang disetujui**.
- SRS tidak menetapkan struktur tabel teknis ("Detail struktur penyimpanan data ... belum ditetapkan"), sehingga Lampiran A dipakai persis sebagaimana diarahkan brief, termasuk tipe VARCHAR untuk enum.
- SRS Bagian 8 hanya memuat AC-01..AC-10; AC-11 berasal dari brief dan diimplementasikan sebagai skenario end-to-end.
- SRS tidak mengatur riwayat bukti dan alasan penolakan pembayaran. Migrasi aditif `0002_proof_history` menambahkan `payments.rejection_reason` dan tabel `payment_proofs` (deviasi aditif yang disetujui). Tidak ada fitur baru di luar SRS Bagian 10: riwayat hanya melengkapi `FR-PAY-01`/`FR-PAY-02`, dan grafik/ekspor hanya melengkapi `FR-REPORT-01`.

## 3. Keputusan teknis tambahan

| # | Keputusan | Alasan |
|---|---|---|
| T-01 | Entitas domain adalah kelas ORM SQLAlchemy 2.0 dengan atribut status privat `_status` dan `@property status` read-only. | Memenuhi encapsulation sekaligus memetakan persis Lampiran A; state pattern menyimpan kode di `_status`. |
| T-02 | Semua operasi tulis lewat `UnitOfWork` sinkron; endpoint FastAPI berupa `def` (threadpool). | `SELECT ... FOR UPDATE` dan transaksi konkurensi lebih sederhana dan dapat diuji dengan PostgreSQL nyata. |
| T-03 | Hash password memakai argon2-cffi; JWT PyJWT di cookie httpOnly `hotel_session`, `SameSite=Lax`, `Secure` hanya di `production`, TTL 8 jam. | NFR-SEC-01, FR-AUTH-03, status akun dicek ulang setiap request. |
| T-04 | Semua error domain mengarah ke satu handler FastAPI; error validasi FastAPI dinormalisasi ke format yang sama. | Format error seragam NFR-USE-02. |
| T-05 | `/api/*` di-rewrite Next.js ke `BACKEND_ORIGIN` (default `http://backend:8000`). Frontend tidak memakai CORS. | Satu origin, cookie httpOnly. |
| T-06 | Next.js 16.4.6 memakai `proxy.ts` (bukan `middleware.ts`, yang deprecated). | Sesuai `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`. |
| T-07 | Data tipe kamar publik di-cache di Server Component Next.js dengan `unstable_cache` + `revalidate`, dan di-invalidate setelah CRUD Admin. | NFR-PERF-01; tidak ada data statis palsu. |
| T-08 | Deviasi environment: Python runtime 3.14.4 (bukan 3.12), Docker CLI tidak tersedia di environment pengembangan. File `docker-compose.yml` tetap dibuat dan divalidasi secara struktural; test dijalankan dengan PostgreSQL lokal + venv. | Keterbatasan environment, bukan perubahan desain. |
| T-09 | Playwright dijalankan memakai kanal `chrome` yang sudah tersedia di environment; tidak mengunduh browser tambahan. | E2E AC-11, AC-09, dan NFR-USE-01 benar-benar dijalankan; hasilnya dicatat di `docs/VERIFICATION.md`. |
| T-10 | Nama produk ditetapkan **Nocturn Haven** (menggantikan placeholder "Aurum Hotel" di brief); email demo memakai domain `nocturnhaven.com`. | Keputusan pengguna. Perubahan hanya branding: UI, metadata, konfigurasi, seed, dokumentasi, dan monogram `N`; tidak ada perubahan fitur atau arsitektur. |
| T-11 | Setiap submit pembayaran menyisipkan satu baris `payment_proofs`; entri terakhir adalah bukti aktif yang dipakai `/payments/{id}/proof`. `Payment.submit()` menghapus `rejection_reason`; `Payment.verify(..., decision=REJECT, reason=...)` mewajibkan alasan dan menyimpannya. | Riwayat tolak → perbaiki → kirim ulang dapat dibuktikan di UI tanpa menimpa bukti lama (FR-PAY-01/02). |
| T-12 | Grafik laporan dan ekspor CSV dibangun dengan SVG/DOM + `Blob` memakai data `GET /admin/reports/timeseries?days=7\|30\|90` dan `GET /admin/reports/room-types`; `days` di luar tiga nilai ditolak dengan `BusinessRuleViolation` Bahasa Indonesia. | Tidak menambah dependency chart dan tidak mengarang data; memperluas FR-REPORT-01 tanpa fitur baru di luar SRS. |
| T-13 | Command palette ⌘K/ctrl+K, breadcrumb, topbar, dan toast dibangun lokal. Toast hanya untuk umpan balik aksi (sukses/gagal), bukan dropdown notifikasi; pesan sukses inline yang sama diganti toast agar tidak duplikat. | Paket UX setara produk tetap patuh SRS: tanpa notifikasi, tanpa dialog/fitur di luar Bagian 10, dan semua teks Bahasa Indonesia. |
| T-14 | Keputusan pengguna terbaru: arah visual frontend mengikuti **Aurelia Grand** (modern luxury / quiet luxury) dengan **shadcn/ui** sebagai fondasi komponen. Token dasar: Warm Ivory `#F7F4ED`, Charcoal `#222321`, Muted Gold `#B49A65`, Soft Beige `#E9E3D8`, Putih, Muted Text `#77746E`; judul Playfair Display, isi Inter. Instruksi lengkap ada di `frontend/AGENTS.md`. | Menggantikan arah warna/font lama di bagian 4 (navy/gold/slate + Plus Jakarta Sans). Boundary, API, fitur, dan SRS Bagian 10 tetap tidak berubah; redesign bukan rewrite. |
| T-15 | Fotografi hero, katalog, detail kamar, dan halaman auth memakai berkas lokal di `frontend/public/images/`, dipetakan di `frontend/lib/photos.ts`. Referensi visual Aurelia Grand dipakai untuk komposisi/hierarki, bukan menyalin kode (repo referensi tidak memiliki lisensi). | Tidak ada ketergantungan host gambar eksternal saat runtime; model data dan kontrak API tidak bertambah field gambar. Primitive shadcn/ui disesuaikan di satu tempat (token, radius, fokus, target sentuh) dan komponen existing (`ConfirmDialog`, `Drawer`, `Field`, `StatusBadge`, `useToast`, `CommandPalette`, `RoomCatalog`) mempertahankan API-nya. |
| T-16 | Keterbacaan untuk pengguna lanjut usia/rabun: ukuran font akar `html` dinaikkan ke 18px, teks di bawah 14px dinaikkan ke `text-sm` (15,75px), target sentuh minimum 48px, fokus 3px emas tua, dan jarak antarhuruf pada label kecil dirapikan. | Seluruh utilitas Tailwind berbasis `rem` ikut membesar; tidak ada fitur baru, tidak ada pengaturan profil, dan teks/selector e2e tidak diubah. Navigasi Admin memakai `min-w-0` agar tidak memaksa lebar halaman saat gulir horizontal. |
| T-17 | Identitas visual baru: **Royal Rooster Heritage Emblem** berupa SVG buatan sendiri di `AnimatedRoosterLogo`. Tiga bulu jengger naik bergantian dalam siklus 5 detik tanpa henti, disusul kilau emas, kemiringan kepala, goresan ornamen, dan motif batik; semuanya CSS keyframe `infinite`, bukan Motion atau timer. | Satu komponen dipakai di header desktop/seluler, footer, hero, halaman loading, panel reservasi, transisi halaman, state kosong/gagal, kartu auth, sidebar Admin, dan `app/icon.svg` statis. Animasi tidak menunggu hover/viewport, tidak berganti saat render ulang (`memo`), dan berhenti hanya pada `prefers-reduced-motion` atau `variant="static"`. Elemen dekoratif ber-`aria-hidden`; tidak ada dependency baru atau perubahan API. |
| T-18 | Bahasa: label tipe kamar diterjemahkan untuk tampilan lewat `roomTypeName()` (`Standar`, `Mewah`, `Ruang Keluarga`, `Utama`, `Keluarga`), sementara nilai API/SRS `Standard`/`Deluxe`/`Suite` tetap dipakai sebagai kunci data. Subtitle header menjadi `Hotel dan Kamar Mewah`, judul katalog menjadi `Akomodasi yang dipilih dengan saksama`, dan `Rating` menjadi `Penilaian`. | Tidak ada lagi kata Inggris yang terlihat di UI kecuali istilah yang diwajibkan e2e/konvensi (`Check-in`, `Check-out`, `Admin`, `Email`, nama hotel, `CSV`, `Esc`, ekstensi berkas). Teks dan selector e2e tidak berubah. |

## 4. Arah desain (unslop)

> **Catatan:** butir di bawah adalah arah historis yang sudah digantikan oleh keputusan T-14 (Aurelia Grand + shadcn/ui, lihat `frontend/AGENTS.md`). Dipertahankan sebagai catatan, bukan acuan implementasi baru.

- **Product:** Sistem reservasi satu hotel yang dipakai tamu untuk memesan kamar dan staf untuk memverifikasi pembayaran serta operasional menginap.
- **Character:** tenang, presisi, hangat.
- **World:** meja resepsionis hotel butik: kertas timbang, tinta navy, amplop krem, lampu sorot lembut.
- **Moments:** ilustrasi SVG arsitektur hotel di hero (satu elemen kaya warna) dan kartu status reservasi dengan detail nyata (tanggal, nomor kamar, nominal) di detail Booking.
- **Signature:** garis emas 2px di bawah heading serif dan indikator aktif emas tipis di sidebar Admin.
- Tidak ada gradient ungu/biru, glassmorphism, blob, glow, emoji sebagai ikon, atau copy generik. Satu set ikon lucide stroke 1.5. Semua teks Bahasa Indonesia.
