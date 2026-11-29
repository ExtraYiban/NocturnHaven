# Pemetaan requirement ke implementasi dan bukti uji

Sumber kebenaran: `SRS-Hotel.md`, `new.txt`, dan keputusan di `docs/DECISIONS.md`. Semua endpoint di bawah berada di bawah prefix `/api/v1`. Halaman Next.js memanggil API melalui rewrite `/api/* → FastAPI` (T-05), sehingga satu origin dipakai untuk cookie `hotel_session`.

Singkatan bukti: `unit` = `backend/tests/unit`, `integration` = `backend/tests/integration/test_acceptance.py`, `e2e` = `frontend/e2e/acceptance.spec.ts`.

Lapisan visual mengikuti keputusan T-14/T-15/T-21 (`docs/DECISIONS.md`): token Aurelia Grand di `frontend/app/globals.css`, primitive shadcn/ui di `frontend/components/ui/`, fotografi lokal di `frontend/public/images/`. Redesign hanya mengubah markup, kelas utilitas, dan komposisi; tidak ada endpoint, state machine, guard `proxy.ts`, atau teks/selector yang dipakai e2e yang diubah. T-19/T-20 menambahkan peta CTA dan alur reservasi berlangkah di atas API yang sama; rute legacy tetap dipertahankan.

## 1. Functional Requirement

| FR | Implementasi backend | Halaman / perilaku UI | Bukti uji |
|---|---|---|---|
| FR-AUTH-01 Registrasi | `POST /auth/register`, `AuthService.register`, `Guest.register`, hash argon2 | `/register`: `AuthCard`, field wajib, toggle kata sandi, CTA `Buat Akun`, tanpa auto-login | `test_ac01_registrasi_login_logout_dan_status_akun`; e2e AC-11 |
| FR-AUTH-02 Login | `POST /auth/login`, `GET /auth/me`, `JwtTokenService`, cookie httpOnly | `/login`: redirect Admin ke `/admin`, Guest ke `/rooms` atau `next` | `test_ac01...`; e2e AC-11, NFR-USE-01 |
| FR-AUTH-03 Logout | `POST /auth/logout` menghapus cookie | `LogoutButton` di header (`SiteHeader`); `queryClient.clear()` | `test_ac01...`; e2e AC-11 |
| FR-USER-01 Daftar pengguna | `GET /admin/users`, `UserService.list_guests` hanya `Guest` | `/admin/users`: tabel, pencarian status, paginasi | `test_fr_user_admin_melihat_dan_mengubah_status_guest` |
| FR-USER-02 Status pengguna | `PATCH /admin/users/{id}/status`, `Guest.activate/deactivate`; `Admin` ditolak | `/admin/users`: dialog ubah status; Admin tidak tersedia di daftar | `test_fr_user_admin_melihat_dan_mengubah_status_guest` (termasuk pencabutan sesi langsung) |
| FR-ROOMTYPE-01 Buat tipe kamar | `POST /admin/room-types`, `CatalogService.create_room_type` | `/admin/room-types`: drawer tambah, validasi Zod | `test_ac02_admin_mengelola_room_type_dan_room` |
| FR-ROOMTYPE-02 Kelola tipe kamar | `GET /room-types`, `PUT`/`DELETE /admin/room-types/{id}`, `ConflictError` bila masih ada kamar | `/admin/room-types`: tabel, drawer ubah, dialog hapus dengan alasan | `test_ac02...`; unit `test_lsp_contracts.py` untuk kontrak repository |
| FR-ROOM-01 Kelola kamar | `GET /rooms`, `GET /admin/rooms`, `POST`/`PUT`/`DELETE /admin/rooms`, nomor unik | `/admin/rooms`: tabel, filter kondisi, dropdown status cepat inline, drawer, dialog hapus | `test_ac02...`; e2e Admin UX |
| FR-ROOM-02 Ketersediaan | `GET /availability` → `CatalogService.availability`, filter `MAINTENANCE`, BR-04 | `/rooms`: grup per tipe, chip nomor, empty state, parameter di URL | `test_ac03_availability_tidak_menawarkan_kamar_tumpang_tindih`; audit performa |
| FR-BOOK-01 Buat Booking | `POST /bookings`, `BookingService.create`, `SELECT … FOR UPDATE`, total `nights × price`, Payment `UNPAID` | `/booking/new`: ringkasan, stepper tamu, rincian harga, satu CTA `Buat Reservasi`; alur baru `/booking` → `guest-details` → `review` → `payment` → `confirmation` memakai endpoint yang sama dengan state di URL | `test_ac04_booking_valid_riwayat_dan_pembatalan`; `test_konkurensi_double_booking_dicegah`; e2e AC-11; uji alur baru sementara (lihat `docs/VERIFICATION.md` bagian 9) |
| FR-BOOK-02 Detail Booking | `GET /bookings/{id}` (pemilik) atau `GET /admin/bookings` + akses Admin | `/bookings/[id]` dan drawer detail di `/admin/bookings` | `test_ac04...`, `test_ac09_otorisasi_guest_tidak_bisa_admin_atau_booking_orang_lain`; e2e AC-11 |
| FR-BOOK-03 Riwayat | `GET /bookings?status&page&page_size`, `BookingService.list_for_guest` | `/bookings`: filter status, paginasi, empty state | `test_ac04...` |
| FR-BOOK-04 Batal | `POST /bookings/{id}/cancel` via state machine | `/bookings/[id]`: tombol kontekstual + dialog; teks `"Pengembalian dana tidak diproses oleh sistem."` untuk `CONFIRMED` | `test_ac04...`; unit `test_booking_states.py`; e2e D-09 |
| FR-PAY-01 Catat pembayaran | `POST /bookings/{id}/payment`, `PaymentService.submit`, `method_for`, bukti opsional/wajib, `PaymentProof` per submit, alasan tolak dihapus saat submit ulang | `/bookings/[id]`: panel sesuai status, alasan Admin bila ditolak, riwayat bukti dengan penanda "Bukti aktif", pratinjau bukti, pilihan metode, unggah bukti, `payment_instructions` | `test_ac05_pembayaran_submisi_verifikasi_dan_penolakan`, `test_riwayat_bukti_dan_alasan_penolakan`; unit `test_payment_rules.py`; e2e AC-11, e2e detail pembayaran |
| FR-PAY-02 Verifikasi | `GET /admin/payments` (`status=ALL` / default `PENDING_VERIFICATION`), `GET /admin/payments/{id}`, `POST /admin/payments/{id}/verify` via `PaymentVerifierDep` dengan `reason` wajib untuk `REJECT` | `/admin/payments`: default `PENDING_VERIFICATION`, filter `Semua status`, drawer pratinjau bukti + riwayat, setujui/tolak dengan field alasan, tampilkan alasan tolak terakhir | `test_ac05...`, `test_riwayat_bukti_dan_alasan_penolakan`; unit `test_payment_rules.py`, `test_lsp_contracts.py`; e2e AC-11, Admin UX, e2e detail pembayaran |
| FR-CHECKIN-01 Check-in | `POST /admin/bookings/{id}/check-in`, `can_check_in`, `checked_in_at` | `/admin/bookings`: tombol kontekstual `Check-in` + alasan bila ditolak; `/bookings/[id]` | `test_ac06_check_in_hanya_untuk_booking_yang_memenuhi_syarat`; e2e AC-11 |
| FR-CHECKOUT-01 Check-out | `POST /admin/bookings/{id}/check-out`, `can_check_out`, `checked_out_at`, room `DIRTY` | `/admin/bookings` dan `/admin/rooms` (dropdown cepat / drawer) | `test_ac07_check_out_membuat_kamar_dirty`; e2e AC-11 |
| FR-REVIEW-01 Review | `POST /bookings/{id}/review`, `ReviewRules`, `Rating` 1–5 | `/bookings/[id]`: form hanya untuk pemilik `CHECKED_OUT` belum terulas | `test_ac08_review_satu_kali_setelah_check_out`; unit `test_review_rules.py`; e2e AC-11 |
| FR-REPORT-01 Laporan | `GET /admin/reports/summary`, `GET /admin/bookings/needing-action`, `GET /admin/reports/timeseries?days=7\|30\|90`, `GET /admin/reports/room-types` | `/admin`: KPI, reservasi terbaru, kondisi kamar, akses cepat, `Perlu tindakan`; `/admin/reports`: grafik SVG, distribusi tipe kamar, tabel data, ekspor CSV dari data API | `test_ac10_laporan_dasar`, `test_laporan_grafik_dan_distribusi_tipe`; e2e Admin UX, e2e Paket inti |

## 2. Non-Functional Requirement

| NFR | Implementasi | Bukti uji |
|---|---|---|
| NFR-SEC-01 | Kolom `users.password` menyimpan hash argon2; `UserOut` tidak pernah memuat password; `useHydrated()` mencegah submit GET native form auth | `test_ac01...` (`"password" not in me.json()`); `Argon2PasswordHasher` |
| NFR-SEC-02 | `AdminUser`/`GuestUser` dependency, `proxy.ts`, guard `app/admin/layout.tsx` | `test_ac02...`, `test_ac09...`; e2e AC-09 |
| NFR-SEC-03 | `get_with_owner` dan kebijakan 404 untuk Booking orang lain; review hanya pemilik | `test_ac09...`; `test_review_rules.py::test_br11_hanya_pemilik` |
| NFR-PERF-01 | Indeks availabilitas, batch `list_ranges_for_rooms`, query paginasi, `unstable_cache` untuk tipe kamar publik | `test_audit_performa_200_kamar_2000_booking` (availability < 0,03s, beranda < 0,05s, batas 2s); ukur langsung SSR `/` `0,029s` |
| NFR-REL-01 | UnitOfWork satu transaksi; `SELECT … FOR UPDATE`; Payment + Booking dibuat sekaligus; state transitions di entitas | `test_konkurensi_double_booking_dicegah`; `test_ac05...`; unit state/payment |
| NFR-USE-01 | Alur Visitor → login → booking → bayar → review; redirect `next` setelah login; label Bahasa Indonesia (termasuk label tipe kamar T-18); ⌘K/ctrl+K untuk navigasi, toast hanya umpan balik aksi; bahasa visual Aurelia Grand + shadcn/ui: ivory/charcoal/gold, Playfair + Inter, ikon lucide stroke 1.5, fokus 3px emas tua, target sentuh ≥48px, responsif 1440/1024/768/390px; lambang Royal Rooster SVG (T-17/T-21) beranimasi infinite di semua penempatan dengan alternatif statis untuk reduced motion; CTA tidak bertabrakan (T-19) dan auth tidak tertahan tirai panjang (T-21) | e2e AC-11, NFR-USE-01, D-09 & Admin UX, e2e Paket inti; uji token, responsivitas, dan animasi lambang secara sementara (lihat `docs/VERIFICATION.md` bagian 8 dan 9) |
| NFR-USE-02 | Satu format error `{"error":{"code","message","fields"}}`, handler DomainError/ValidationError (`localized_validation_message`)/HTTP/500, Zod + RHF di form | `test_ac04...` (422), `test_ac05...` (422), unit rules; e2e memperagakan pesan validasi |
| NFR-MAIN-01 | `docs/DECISIONS.md`, `docs/TRACEABILITY.md`, `docs/OOP_SOLID.md`, `docs/VERIFICATION.md`, commit per fase | Dokumentasi dan riwayat Git |
| NFR-COMP-01 | Tailwind responsif, target ≥44px, `:focus-visible`, `aria-live`, `prefers-reduced-motion`; dijalankan di Chrome desktop | e2e 3 skenario pada Chromium/Chrome; audit UX di `docs/VERIFICATION.md` |

## 3. Business Rule

| BR | Aturan | Implementasi | Bukti uji |
|---|---|---|---|
| BR-01 | `check_out > check_in` | `DateRange.__post_init__` + `CheckOutAfterCheckInRule` | `test_br01_check_out_harus_setelah_check_in`, `test_br01_aturan_ditolak`, `test_br01_valid`, `test_ac04...` |
| BR-02 | Tamu ≤ kapasitas | `GuestCapacityRule`, stepper dibatasi `room.capacity` | `test_br02_kapasitas`, `test_ac04...` |
| BR-03 | `MAINTENANCE` tidak dipesan | `RoomNotInMaintenanceRule`, filter repository | `test_br03_maintenance`, `test_ac02...` |
| BR-04 | Tidak ada overlap `[in, out)` | `NoOverlapRule`, `DateRange.overlaps`, lock Room, antrean penyediaan | `test_br04_tumpang_tindih_setengah_terbuka`, `test_ac03...`, `test_konkurensi_double_booking_dicegah` |
| BR-05 | Booking memiliki Payment | `BookingService.create` membuat Payment `UNPAID`/`UNSET` dalam satu UoW | `test_payment_create_mengikuti_br05`, `test_ac04...` |
| BR-06 | `CONFIRMED` hanya setelah pembayaran terverifikasi | `PendingPaymentState.can_confirm`, `Payment.verify()` mengubah keduanya | `test_pending_payment_menolak_konfirmasi_tanpa_verifikasi`, `test_verifikasi_mengonfirmasi_booking_dalam_satu_entitas`, `test_ac05...` |
| BR-07 | Check-in hanya untuk Booking dikonfirmasi | `ConfirmedState.can_check_in` (tanggal + kamar bersih) | `test_confirmed_check_in_membutuhkan_tanggal_dan_kamar_bersih`, `test_ac06...` |
| BR-08 | Check-out hanya setelah check-in | `CheckedInState.can_check_out` | `test_check_out_membuat_kamar_dirty_dan_final`, `test_ac07...` |
| BR-09 | Review setelah `CHECKED_OUT` | `ReviewRules`, `CheckedOutState.can_review` | `test_br09_review_hanya_setelah_check_out`, `test_ac08...` |
| BR-10 | Satu Booking satu Review | `ReviewRules` + `IReviewRepository.get_by_booking` | `test_br10_satu_booking_satu_review`, `test_ac08...` |
| BR-11 | Guest hanya melihat Booking sendiri | `get_with_owner`, `list_for_guest` | `test_br11_hanya_pemilik`, `test_ac09...` |
| BR-12 | Nomor kamar unik | `Room.get_by_number` + constraint unik; `ConflictError` di service | `test_ac02...` (CRUD), migrasi `0001_initial` |

## 4. Acceptance Criteria

| AC | Skenario | Bukti otomatis |
|---|---|---|
| AC-01 | Registrasi, login per role, logout | `test_ac01...` + e2e registrasi/login |
| AC-02 | Admin mengelola tipe kamar, kamar, kondisi kamar | `test_ac02...` + UI `/admin/room-types`, `/admin/rooms` |
| AC-03 | Availability tidak menawarkan kamar bertabrakan | `test_ac03...` |
| AC-04 | Booking valid, riwayat, pembatalan | `test_ac04...` + e2e AC-11 |
| AC-05 | Submit, verifikasi, penolakan pembayaran | `test_ac05...` + e2e AC-11 |
| AC-06 | Check-in yang memenuhi syarat | `test_ac06...` + e2e AC-11 |
| AC-07 | Check-out dan kamar menjadi `DIRTY` | `test_ac07...` + e2e AC-11 |
| AC-08 | Satu review setelah check-out | `test_ac08...` + e2e AC-11 |
| AC-09 | Guest tidak masuk Admin / Booking orang lain | `test_ac09...` + e2e AC-09 |
| AC-10 | Laporan tiga blok | `test_ac10...` |
| AC-11 | Alur lengkap registrasi sampai review | `test_ac11_alur_lengkap_registrasi_sampai_review` + e2e AC-11 melalui UI |

## 5. Inventaris endpoint

| Grup | Endpoint |
|---|---|
| Autentikasi | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Katalog publik | `GET /room-types`, `GET /rooms`, `GET /availability?check_in&check_out&guests` |
| Booking Guest | `POST /bookings`, `GET /bookings?status&page&page_size`, `GET /bookings/{id}`, `POST /bookings/{id}/cancel`, `POST /bookings/{id}/payment`, `POST /bookings/{id}/review` |
| Pembayaran | `GET /payments/{id}/proof` |
| Admin katalog | `GET /admin/rooms`, `POST/PUT/DELETE /admin/rooms[/{id}]`, `POST/PUT/DELETE /admin/room-types[/{id}]` |
| Admin pengguna | `GET /admin/users?page&page_size`, `PATCH /admin/users/{id}/status` |
| Admin operasional | `GET /admin/bookings?status&search&page&page_size`, `GET /admin/bookings/needing-action`, `POST /admin/bookings/{id}/check-in`, `POST /admin/bookings/{id}/check-out` |
| Admin pembayaran | `GET /admin/payments?status&page&page_size` (default `PENDING_VERIFICATION`, `ALL` untuk semua status), `GET /admin/payments/{id}`, `POST /admin/payments/{id}/verify` dengan `decision` dan `reason` opsional (wajib untuk `REJECT`) |
| Admin laporan | `GET /admin/reports/summary`, `GET /admin/reports/timeseries?days=7\|30\|90`, `GET /admin/reports/room-types` |

Semua daftar memakai `page` dan `page_size` dengan `page_size` maksimal 100. Respons sukses dan error memakai kontrak yang sama seperti yang diverifikasi di `docs/VERIFICATION.md`.

## 6. Halaman per peran

| Peran | Halaman |
|---|---|
| Visitor | `/`, `/room-types/[id]`, `/rooms`, `/login`, `/register` |
| Guest | `/`, `/room-types/[id]`, `/rooms`, `/booking/new`, `/bookings`, `/bookings/[id]` |
| Admin | `/admin`, `/admin/users`, `/admin/room-types`, `/admin/rooms`, `/admin/bookings`, `/admin/payments`, `/admin/reports`, `/bookings/[id]` (baca detail) |
