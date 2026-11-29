# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## HOTEL MANAGEMENT SYSTEM (VERSI 3.0 - COMPLETE & PRODUCTION-READY)

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
SRS ini mendefinisikan kebutuhan fungsional, non-fungsional, arsitektur halaman, aturan bisnis, skema basis data, serta protokol penjaminan kualitas (*Quality Gate*) untuk **Hotel Management System**. Dokumen ini menjadi acuan tunggal bagi tim pengembang (*frontend* dan *backend*), desainer UI/UX, dan penguji (*QA*) untuk membangun website hotel yang lengkap, terarah, dan bebas dari pengulangan aksi (*CTA redundancy*).

### 1.2 Tujuan Sistem
1. Menyediakan portal informasi publik hotel yang komprehensif (profil, galeri, fasilitas, promo aktif, ulasan tamu, dan FAQ).
2. Memfasilitasi alur reservasi kamar secara mulus dari pencarian ketersediaan tanggal hingga konfirmasi pesanan.
3. Mendukung penerapan kode promo/voucher untuk meningkatkan konversi pemesanan.
4. Mencatat dan memverifikasi pembayaran reservasi secara transparan.
5. Mendukung operasional resepsionis dalam proses *check-in*, pemenuhan layanan kamar digital (*SmartRoom Service*), dan *check-out*.
6. Menyediakan dokumen *Invoice* digital siap cetak (*print-ready*) bagi tamu dan pengelola.
7. Menyediakan ringkasan operasional dan fitur ekspor laporan keuangan (`.csv`) bagi Admin.

### 1.3 Ruang Lingkup Sistem
Sistem mencakup operasional satu properti hotel terpadu dengan tiga peran pengguna (**Visitor**, **Guest**, **Admin**) yang dibagi dalam tiga lapisan fitur:
* **Lapisan 1 — Core Loop (Operasional Inti):** Autentikasi & Manajemen Pengguna, Manajemen Tipe Kamar & Unit Kamar, Cek Ketersediaan (*Availability*), Pembuatan & Pembatalan Booking, Pembayaran & Verifikasi Manual, Check-in, Check-out, dan Review Terverifikasi.
* **Lapisan 2 — Hotel Experience (Pengalaman Menginap):** Katalog Fasilitas Hotel (*Amenities*), Layanan Kamar Digital (*SmartRoom Service* untuk makanan, *housekeeping*, dan *laundry* saat tamu menginap), serta Pusat Informasi & FAQ Hotel.
* **Lapisan 3 — Conversion & Reporting (Nilai Tambah Website):** Sistem Kode Promo & Voucher, Cetak/Unduh Invoice Digital, dan Ekspor Laporan Operasional (`.csv`).

### 1.4 Di Luar Ruang Lingkup (*Out of Scope*)
Fitur berikut secara eksplisit dikeluarkan dari rilis ini guna menjaga stabilitas sistem dan ketepatan jadwal:
1. Verifikasi OTP via SMS atau WhatsApp Gateway.
2. Integrasi *payment gateway* otomatis (pembayaran menggunakan metode transfer dengan unggah bukti).
3. Notifikasi email/WhatsApp otomatis pihak ketiga.
4. *Reschedule* tanggal menginap mandiri dan *refund* otomatis lintas bank.
5. Akses pintu kamar berbasis IoT / QR Code fisik.
6. *Dynamic pricing* otomatis berbasis algoritma okupansi harian.

### 1.5 Definisi dan Istilah

| Istilah | Definisi |
| :--- | :--- |
| **Visitor** | Pengunjung publik tanpa sesi login yang dapat mengeksplorasi seluruh informasi publik dan ketersediaan kamar. |
| **User** | Pengguna terdaftar dalam sistem (terdiri dari peran *Guest* dan *Admin*). |
| **Guest** | Pengguna terdaftar yang melakukan reservasi, menerapkan promo, membayar, memesan layanan kamar, mencetak invoice, dan memberi ulasan. |
| **Admin** | Staf/pengelola hotel yang mengatur data master, verifikasi pembayaran, operasional *check-in/out*, pesanan layanan, promo, dan laporan. |
| **Room Type** | Kategori kamar berdasarkan spesifikasi dan tarif dasar per malam (contoh: *Standard*, *Deluxe*, *Executive Suite*). |
| **Room** | Unit kamar fisik dengan nomor unik yang terikat pada satu *Room Type*. |
| **Facility** | Sarana penunjang hotel (kolam renang, restoran, *gym*, spa, ruang rapat). |
| **Promo** | Kode voucher potongan harga (persentase atau nominal tetap) dengan syarat minimum menginap dan kuota tertentu. |
| **Booking** | Transaksi reservasi kamar oleh Guest untuk periode menginap tertentu. |
| **Payment** | Data pembayaran yang terasosiasi dengan satu *Booking*. |
| **Room Service** | Layanan tambahan yang dapat dipesan Guest selama berstatus `CHECKED_IN`. |
| **Invoice** | Bukti tagihan dan pelunasan resmi yang dihasilkan sistem setelah pembayaran terverifikasi. |
| **Review** | Penilaian (skala 1–5) dan ulasan teks yang diberikan Guest setelah status booking `CHECKED_OUT`. |

---

## 2. Deskripsi Umum Sistem

### 2.1 Perspektif Produk
Hotel Management System dirancang sebagai aplikasi web modern yang memisahkan secara tegas antara **area eksplorasi publik** dan **area transaksional**. Sistem menerapkan pola *Lazy Authentication* (pengunjung bebas menelusuri kamar, fasilitas, promo, dan mengecek ketersediaan tanggal sebelum diminta masuk/daftar) serta aturan ketat satu *Primary Call-to-Action* (CTA) per layar.

### 2.2 Aktor Sistem

| Aktor | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Visitor** | Pengunjung publik belum login. | Beranda, Katalog Kamar, Detail Kamar, Cek Ketersediaan, Fasilitas Hotel, Katalog Layanan, Penawaran Promo, Ulasan Publik, FAQ, Registrasi, dan Login. |
| **Guest** | Tamu hotel terautentikasi. | Seluruh akses Visitor + Buat/Batalkan Booking, Terapkan Kode Promo, Unggah Bukti Bayar, Pesan *Room Service* (saat `CHECKED_IN`), Cetak Invoice, Riwayat Booking, dan Beri Review. |
| **Admin** | Pengelola operasional hotel. | Kelola User, *Room Type*, *Room*, *Facility*, *Room Service*, *Promo*, *FAQ*, Verifikasi Pembayaran, Proses *Check-in/out*, Proses Pesanan Layanan, Cetak Invoice, dan Export Laporan CSV. |

### 2.3 Alur Utama Sistem (*End-to-End User Flow*)
1. **Eksplorasi Publik (Visitor):** Membuka Beranda $\rightarrow$ Menjelajahi Fasilitas, Promo Aktif, atau Tipe Kamar $\rightarrow$ Memasukkan tanggal *check-in* & *check-out* untuk mengecek ketersediaan unit kamar.
2. **Autentikasi Terpicu (*Lazy Auth*):** Saat Visitor menekan tombol **Lanjut Reservasi** pada kamar pilihan, sistem mengarahkan ke halaman Login/Registrasi jika belum memiliki sesi aktif, lalu mengembalikannya langsung ke form reservasi.
3. **Reservasi, Promo & Pembayaran (Guest):** Guest mengisi jumlah tamu & kode promo opsional $\rightarrow$ Sistem membuat Booking (`PENDING_PAYMENT`) $\rightarrow$ Guest mengunggah bukti pembayaran (`PENDING_VERIFICATION`).
4. **Verifikasi & Kedatangan (Admin):** Admin memverifikasi pembayaran (`VERIFIED` $\rightarrow$ Booking menjadi `CONFIRMED`, Invoice aktif) $\rightarrow$ Pada tanggal kedatangan, Admin melakukan **Check-in** (`CHECKED_IN`).
5. **Masa Menginap (Guest & Admin):** Selama status `CHECKED_IN`, Guest memesan makanan/layanan via *SmartRoom Service*, dan Admin memperbarui status pengantaran hingga selesai (`DELIVERED`).
6. **Kepulangan, Invoice & Ulasan (Admin & Guest):** Admin melakukan **Check-out** (`CHECKED_OUT`, status kamar otomatis menjadi `DIRTY`) $\rightarrow$ Guest dapat mengunduh **Invoice Akhir** dan memberikan **Review** terverifikasi.

### 2.4 Asumsi & Batasan Sistem
* Hotel beroperasi sebagai satu properti tunggal dengan nomor unit kamar yang unik.
* Satu transaksi *Booking* pada versi ini mencakup satu unit kamar untuk satu akun *Guest*.
* Pajak hotel dan biaya layanan dianggap sudah termasuk (*inclusive*) dalam harga kamar dan harga *Room Service*.
* Pengembalian dana (*refund*) atas pembatalan yang sah diproses secara manual di luar sistem setelah status booking berubah menjadi `CANCELLED`.

### 2.5 Arsitektur Halaman & Hierarki CTA (*Sitemap & Entry Points*)
Untuk mencegah pengulangan tombol (*CTA redundancy*) pada antarmuka web, setiap halaman wajib mematuhi pembagian fungsi dan batas aksi utama berikut:

| Halaman / Route | Aktor | Fokus Konten | Primary CTA (Maks. 1 per Viewport) | Secondary CTA / Aksi Lokal |
| :--- | :--- | :--- | :--- | :--- |
| **Beranda (`/`)** | Visitor / Guest | *Hero banner*, widget pencarian tanggal, *highlight* fasilitas, promo aktif, & ulasan pilihan. | **Cari Ketersediaan** (Submit form tanggal $\rightarrow$ `/rooms`) | Salin Kode Promo (aksi lokal), Lihat Fasilitas (`/facilities`), Lihat Kamar (`/rooms`) |
| **Katalog Kamar (`/rooms`)** | Visitor / Guest | Daftar *Room Type* beserta jumlah unit tersedia pada tanggal terpilih. | **Lihat Detail & Pesan** (Arahkan ke `/rooms/:id`) | Ubah Filter Tanggal & Jumlah Tamu |
| **Detail Kamar (`/rooms/:id`)** | Visitor / Guest | Galeri foto kamar, fasilitas kamar, kapasitas, harga, & ulasan spesifik kamar. | **Lanjut Reservasi** (Trigger login jika Visitor $\rightarrow$ `/booking/new`) | Kembali ke Daftar Kamar |
| **Fasilitas Hotel (`/facilities`)** | Visitor / Guest | Daftar sarana publik hotel (kolam renang, restoran, *gym*, dll.) & jam operasional. | **Cek Ketersediaan Kamar** (Arahkan ke `/rooms`) | Kembali ke Beranda |
| **Katalog Layanan (`/services`)** | Visitor / Guest | Daftar menu makanan, *laundry*, dan *housekeeping* hotel. | **Pesan Layanan** (Aktif hanya jika Guest berstatus `CHECKED_IN`) | Kembali ke Beranda |
| **Bantuan & FAQ (`/faq`)** | Visitor / Guest | Pertanyaan umum seputar jam *check-in/out*, kebijakan pembatalan, dan pembayaran. | **Hubungi Resepsionis / Mulai Reservasi** | Filter Kategori FAQ |
| **Form Reservasi (`/booking/new`)** | Guest | Ringkasan kamar, tanggal, jumlah tamu, input kode promo, & kalkulasi total akhir. | **Konfirmasi Pesanan** (Membuat Booking $\rightarrow$ `/my-bookings/:id`) | Terapkan Kode Promo (aksi lokal) |
| **Riwayat Saya (`/my-bookings`)** | Guest | Daftar reservasi aktif & lampau dengan tombol aksi dinamis sesuai status. | **Kontekstual per Status:**<br>• `UNPAID`/`REJECTED` $\rightarrow$ **Bayar Sekarang**<br>• `CONFIRMED`/`CHECKED_IN` $\rightarrow$ **Cetak Invoice**<br>• `CHECKED_OUT` $\rightarrow$ **Beri Ulasan** | Lihat Detail / Batalkan Booking |
| **Halaman Invoice (`/invoice/:id`)** | Guest / Admin | Dokumen rincian biaya kamar, diskon promo, tagihan *Room Service*, & status lunas. | **Cetak / Simpan PDF** (`window.print()`) | Kembali ke Detail Booking |
| **Dashboard Admin (`/admin/*`)** | Admin | Panel operasional terpadu (Kamar, Booking, Pembayaran, Layanan, Promo, Laporan). | **Aksi Operasional Spesifik per Modul** (Verify, Check-in, Check-out, Export CSV) | Filter & Pencarian Data |

---

## 3. Kebutuhan Fungsional (*Functional Requirements*)

### 3.1 Modul Autentikasi & Pengguna (`FR-AUTH` & `FR-USER`)
* **FR-AUTH-01 - Registrasi Akun (Visitor):** Visitor dapat membuat akun *Guest* baru dengan input nama lengkap, email unik, nomor telepon, dan password.
* **FR-AUTH-02 - Login Berbasis Peran (Guest/Admin):** Pengguna masuk menggunakan email dan password. Sistem mengarahkan *Guest* ke halaman sebelumnya/beranda dan *Admin* ke *Dashboard Admin*.
* **FR-AUTH-03 - Logout (Guest/Admin):** Pengguna dapat mengakhiri sesi aktif dan menghapus token/sesi autentikasi.
* **FR-USER-01 - Kelola Daftar Pengguna (Admin):** Admin dapat melihat daftar akun *Guest* dan mengubah status akun (`ACTIVE` atau `INACTIVE`). Akun `INACTIVE` ditolak saat mencoba login.

### 3.2 Modul Kamar & Ketersediaan (`FR-ROOMTYPE` & `FR-ROOM`)
* **FR-ROOMTYPE-01 - Kelola Tipe Kamar (Admin):** Admin dapat menambah, mengubah, dan menghapus *Room Type* (nama, deskripsi, kapasitas maksimal, harga per malam, fasilitas kamar). Penghapusan ditolak jika masih terikat dengan data *Room*.
* **FR-ROOM-01 - Kelola Unit Kamar (Admin):** Admin dapat menambah, mengubah nomor kamar (unik), menetapkan *Room Type*, dan memperbarui status operasional kamar (`CLEAN`, `DIRTY`, `MAINTENANCE`).
* **FR-ROOM-02 - Cek Ketersediaan Kamar (Visitor/Guest):** Pengguna memasukkan tanggal *check-in* dan *check-out* (serta jumlah tamu opsional). Sistem menampilkan daftar *Room Type* beserta jumlah unit kamar berstatus `CLEAN` atau `DIRTY` (selama tidak bertabrakan jadwal) yang tidak memiliki reservasi aktif pada rentang tanggal tersebut.
* **FR-ROOM-03 - Lihat Katalog & Detail Kamar Publik (Visitor/Guest):** Pengguna dapat melihat detail spesifikasi, galeri, harga, dan ulasan setiap *Room Type* tanpa wajib memasukkan tanggal terlebih dahulu.

### 3.3 Modul Fasilitas, Layanan Kamar & Informasi Publik (`FR-FACILITY`, `FR-SERVICE`, `FR-FAQ`)
* **FR-FACILITY-01 - Kelola Fasilitas Hotel (Admin):** Admin dapat melakukan operasi CRUD pada data fasilitas hotel (nama fasilitas, deskripsi, jam operasional, lokasi/lantai, dan URL foto).
* **FR-FACILITY-02 - Lihat Katalog Fasilitas (Visitor/Guest):** Pengunjung dapat melihat daftar lengkap fasilitas hotel pada halaman publik `/facilities`.
* **FR-SERVICE-01 - Kelola Katalog Layanan Kamar (Admin):** Admin dapat melakukan CRUD item layanan kamar (nama item, kategori [`FOOD`, `HOUSEKEEPING`, `LAUNDRY`], harga, dan status ketersediaan).
* **FR-SERVICE-02 - Pesan Layanan Kamar / *SmartRoom Service* (Guest):** Guest yang memiliki reservasi aktif berstatus `CHECKED_IN` dapat memesan satu atau beberapa item layanan ke nomor kamarnya.
* **FR-SERVICE-03 - Proses Pesanan Layanan Kamar (Admin):** Admin melihat daftar pesanan layanan masuk dan memperbarui statusnya (`PENDING` $\rightarrow$ `PREPARING` $\rightarrow$ `DELIVERED` atau `CANCELLED`). Pesanan berstatus `DELIVERED` otomatis ditambahkan ke rincian tagihan booking.
* **FR-FAQ-01 - Kelola & Tampilkan FAQ (Admin & Visitor/Guest):** Admin dapat mengelola daftar pertanyaan dan jawaban umum hotel; Visitor/Guest dapat membacanya pada halaman `/faq`.

### 3.4 Modul Promo & Reservasi (`FR-PROMO` & `FR-BOOK`)
* **FR-PROMO-01 - Kelola Kode Promo (Admin):** Admin dapat membuat dan mengelola kode promo (kode unik, jenis potongan [`PERCENT` atau `FIXED`], nilai potongan, minimal malam menginap, batas tanggal berlaku, kuota maksimal, dan status aktif).
* **FR-PROMO-02 - Terapkan Kode Promo (Guest):** Pada halaman form reservasi, Guest dapat memasukkan kode promo. Sistem memvalidasi keaktifan, masa berlaku, syarat minimal malam, dan sisa kuota sebelum menghitung ulang `discount_amount` dan `final_amount`.
* **FR-BOOK-01 - Membuat Booking (Guest):** Guest memilih *Room Type*, tanggal *check-in*, tanggal *check-out*, jumlah tamu, dan kode promo (opsional). Sistem secara otomatis mengalokasikan satu unit *Room* yang tersedia, menghitung total malam $\times$ harga kamar dikurangi diskon promo, mengurangi kuota promo jika dipakai, dan menyimpan Booking dengan status `PENDING_PAYMENT`.
* **FR-BOOK-02 - Lihat Riwayat & Detail Booking (Guest/Admin):** Guest melihat daftar dan detail booking miliknya sendiri; Admin dapat melihat seluruh transaksi booking hotel.
* **FR-BOOK-03 - Batalkan Booking (Guest):** Guest dapat membatalkan booking miliknya selama memenuhi aturan batas waktu pembatalan (`BR-13`). Status berubah menjadi `CANCELLED` dan kuota promo (jika ada) dikembalikan.

### 3.5 Modul Pembayaran, Operasional Menginap & Invoice (`FR-PAY`, `FR-CHECK`, `FR-INVOICE`)
* **FR-PAY-01 - Unggah Bukti Pembayaran (Guest):** Guest memilih metode pembayaran (Transfer Bank / E-Wallet) dan mengunggah bukti pembayaran untuk Booking berstatus `PENDING_PAYMENT` (atau `REJECTED`). Status Payment berubah menjadi `PENDING_VERIFICATION`.
* **FR-PAY-02 - Verifikasi Pembayaran (Admin):** Admin memeriksa bukti pembayaran dan memilih **Setujui** atau **Tolak**.
  * Jika disetujui: Status Payment menjadi `VERIFIED` dan status Booking otomatis berubah menjadi `CONFIRMED`.
  * Jika ditolak: Status Payment menjadi `REJECTED` dan Booking tetap `PENDING_PAYMENT` agar Guest dapat mengunggah ulang bukti yang valid.
* **FR-CHECKIN-01 - Proses Check-in (Admin):** Admin mencatat kedatangan tamu untuk Booking berstatus `CONFIRMED` pada tanggal kedatangan. Status Booking berubah menjadi `CHECKED_IN`.
* **FR-CHECKOUT-01 - Proses Check-out (Admin):** Admin mencatat kepulangan tamu untuk Booking berstatus `CHECKED_IN`. Status Booking berubah menjadi `CHECKED_OUT` dan status unit *Room* terkait otomatis berubah menjadi `DIRTY`.
* **FR-INVOICE-01 - Cetak / Lihat Invoice Digital (Guest/Admin):** Sistem menampilkan halaman invoice siap cetak (`print-ready`) untuk Booking dengan pembayaran `VERIFIED`, mencakup kode booking, data tamu, rincian malam menginap, potongan promo, rincian pesanan *Room Service* berstatus `DELIVERED`, serta total keseluruhan.

### 3.6 Modul Ulasan & Pelaporan (`FR-REVIEW` & `FR-REPORT`)
* **FR-REVIEW-01 - Beri Ulasan (Guest):** Guest memberikan rating (1–5) dan komentar untuk Booking miliknya yang sudah berstatus `CHECKED_OUT` dan belum pernah diulas.
* **FR-REVIEW-02 - Tampilkan Ulasan Publik (Visitor/Guest):** Sistem menampilkan daftar ulasan terverifikasi beserta rata-rata rating pada halaman Beranda dan Detail Kamar.
* **FR-REPORT-01 - Lihat Ringkasan Operasional (Admin):** Admin melihat statistik jumlah booking aktif, okupansi kamar (`CLEAN`, `DIRTY`, `MAINTENANCE`), dan total pendapatan terverifikasi.
* **FR-REPORT-02 - Ekspor Laporan Keuangan CSV (Admin):** Admin dapat memilih rentang tanggal (`start_date` hingga `end_date`) dan mengunduh rekapitulasi transaksi pembayaran terverifikasi beserta pendapatan layanan kamar dalam format `.csv`.

---

## 4. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)

| ID | Kategori | Spesifikasi Requirement |
| :--- | :--- | :--- |
| **NFR-SEC-01** | Keamanan Kredensial | Password wajib disimpan menggunakan algoritma *hashing* satu arah yang aman (seperti `bcrypt` atau `Argon2`). |
| **NFR-SEC-02** | Kontrol Akses (RBAC) | Seluruh *endpoint* dan halaman `/admin/*` wajib dilindungi *middleware* otorisasi peran `ADMIN`. |
| **NFR-SEC-03** | Isolasi Data Tamu | Guest hanya dapat membaca, membatalkan, membayar, dan mencetak invoice milik `guest_id` dirinya sendiri. |
| **NFR-USE-01** | Anti-Redundansi CTA | Setiap tampilan layar (*viewport*) dibatasi maksimal **satu** *Primary Call-to-Action* utama menuju tahap konversi berikutnya. |
| **NFR-USE-02** | Aksi Dinamis Berbasis Status | Pada daftar reservasi, tombol aksi wajib menyesuaikan status transaksi secara kontekstual (tidak menampilkan tombol yang tidak relevan). |
| **NFR-USE-03** | Penanganan State Kosong | Sistem wajib menampilkan pesan informatif dan navigasi alternatif saat hasil pencarian kamar kosong (*Empty State*) atau terjadi kesalahan input. |
| **NFR-REL-01** | Integritas Transaksi | Proses alokasi unit kamar saat pembuatan Booking wajib menggunakan transaksi basis data (*database transaction/locking*) untuk mencegah *double booking* bersamaan. |
| **NFR-PERF-01** | Waktu Respons | Pencarian ketersediaan kamar dan pemuatan halaman utama harus selesai dalam waktu $\le 2$ detik pada kondisi normal. |
| **NFR-COMP-01** | Responsivitas Antarmuka | Seluruh halaman publik, form pemesanan, halaman cetak invoice, dan tabel Admin harus dapat digunakan dengan baik pada layar *desktop* maupun *mobile*. |

---

## 5. Aturan Bisnis (*Business Rules*)

| ID | Aturan Bisnis |
| :--- | :--- |
| **BR-01** | Tanggal *check-out* wajib lebih besar minimal 1 hari daripada tanggal *check-in* ($\text{check\_out} > \text{check\_in}$). |
| **BR-02** | Jumlah tamu (`guest_count`) tidak boleh melebihi kapasitas maksimal (`capacity`) dari *Room Type* yang dipilih. |
| **BR-03** | Unit kamar dengan status `MAINTENANCE` tidak boleh dialokasikan ke dalam transaksi reservasi baru. |
| **BR-04** | Satu unit kamar fisik tidak boleh memiliki dua transaksi Booking aktif (`PENDING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`) dengan rentang tanggal yang saling bertumpang tindih. |
| **BR-05** | Satu kode promo hanya berlaku satu kali per transaksi Booking dan tidak boleh menghasilkan total biaya akhir bernilai negatif ($\text{final\_amount} \ge 0$). |
| **BR-06** | Kuota promo berkurang 1 saat Booking dibuat, dan wajib dikembalikan (`quota + 1`) apabila Booking dibatalkan (`CANCELLED`) sebelum diverifikasi. |
| **BR-07** | Status Booking hanya dapat berubah menjadi `CONFIRMED` setelah Admin memverifikasi pembayaran (`VERIFIED`). |
| **BR-08** | Proses *Check-in* hanya diizinkan untuk Booking berstatus `CONFIRMED` dengan unit kamar berstatus `CLEAN`. |
| **BR-09** | Proses *Check-out* hanya diizinkan untuk Booking berstatus `CHECKED_IN`, dan secara otomatis mengubah status unit kamar menjadi `DIRTY`. |
| **BR-10** | Pemesanan *SmartRoom Service* hanya dapat dilakukan oleh Guest pada Booking yang berstatus `CHECKED_IN`. |
| **BR-11** | Review hanya dapat dikirimkan oleh Guest setelah Booking berstatus `CHECKED_OUT`, dengan batasan maksimal satu Review per Booking. |
| **BR-12** | Pembatalan Booking mandiri oleh Guest hanya diizinkan jika status masih `PENDING_PAYMENT` atau `CONFIRMED` dan dilakukan minimal $H-1$ sebelum tanggal *check-in*. |
| **BR-13** | Invoice resmi hanya dapat diterbitkan untuk Booking dengan status pembayaran `VERIFIED`. |

---

## 6. Definisi Status (*State Machine*)

| Entitas | Status Valid | Keterangan & Transisi |
| :--- | :--- | :--- |
| **Booking** | `PENDING_PAYMENT` $\rightarrow$ `CONFIRMED` $\rightarrow$ `CHECKED_IN` $\rightarrow$ `CHECKED_OUT` (atau `CANCELLED`) | Mengatur siklus hidup reservasi tamu dari pemesanan hingga selesai menginap. |
| **Payment** | `UNPAID` $\rightarrow$ `PENDING_VERIFICATION` $\rightarrow$ `VERIFIED` / `REJECTED` | Mengatur status validasi bukti transfer antara Guest dan Admin. |
| **Room** | `CLEAN` / `DIRTY` / `MAINTENANCE` | Mengatur kesiapan fisik unit kamar untuk menerima tamu baru. |
| **Service Order** | `PENDING` $\rightarrow$ `PREPARING` $\rightarrow$ `DELIVERED` / `CANCELLED` | Mengatur alur pemenuhan pesanan *SmartRoom Service* selama tamu menginap. |

---

## 7. Kebutuhan Data & Skema Basis Data (11 Tabel)

### 7.1 Daftar Tabel Sistem
1. `users` — Menyimpan akun *Guest* dan *Admin* (`id`, `name`, `email`, `phone`, `password`, `role`, `status`, `created_at`).
2. `room_types` — Kategori kamar (`id`, `name`, `description`, `capacity`, `price_per_night`, `image_url`).
3. `rooms` — Unit kamar fisik (`id`, `room_type_id`, `room_number`, `status`).
4. `facilities` — Katalog fasilitas hotel (`id`, `name`, `description`, `operating_hours`, `location`, `image_url`).
5. `faqs` — Pertanyaan umum hotel (`id`, `category`, `question`, `answer`, `is_published`).
6. `promos` — Kode voucher diskon (`id`, `code`, `discount_type`, `discount_value`, `min_nights`, `quota`, `valid_until`, `is_active`).
7. `bookings` — Transaksi reservasi utama (`id`, `booking_code`, `guest_id`, `room_id`, `promo_id`, `check_in_date`, `check_out_date`, `guest_count`, `base_amount`, `discount_amount`, `final_amount`, `status`, `created_at`).
8. `payments` — Catatan pembayaran reservasi (`id`, `booking_id`, `amount`, `method`, `proof_url`, `status`, `verified_at`, `verified_by`).
9. `room_services` — Katalog menu/layanan kamar (`id`, `name`, `category`, `price`, `is_available`).
10. `room_service_orders` — Transaksi pesanan layanan saat menginap (`id`, `booking_id`, `room_service_id`, `quantity`, `subtotal`, `notes`, `status`, `created_at`).
11. `reviews` — Ulasan pasca-menginap (`id`, `booking_id`, `guest_id`, `rating`, `comment`, `created_at`).

### 7.2 Hubungan Relasi Utama
* `users` ($1:N$) `bookings` & `reviews`
* `room_types` ($1:N$) `rooms`
* `rooms` ($1:N$) `bookings`
* `promos` ($1:N$) `bookings` (opsional/nullable)
* `bookings` ($1:1$) `payments`
* `bookings` ($1:0..1$) `reviews`
* `bookings` ($1:N$) `room_service_orders`
* `room_services` ($1:N$) `room_service_orders`

---

## 8. Prioritas Pengembangan & Protokol *Quality Gate*

Untuk memastikan penambahan fitur memperkaya kualitas website tanpa merusak stabilitas sistem, pengembangan **wajib** dieksekusi secara bertahap melalui tiga *Quality Gate*:

| Tahap / Gate | Kategori MoSCoW | Fitur yang Dikerjakan | Syarat Lolos (*Definition of Done*) |
| :--- | :--- | :--- | :--- |
| **Gate 1: Core Loop** | **MUST HAVE** | Auth, *Room Type*, *Room*, *Availability*, *Booking*, *Payment Verification*, *Check-in*, *Check-out*, *Review*, & Sitemap Anti-Redundansi CTA. | 0% kegagalan pada uji *double-booking*; alur penuh dari registrasi hingga *review* berjalan lancar tanpa *error* 500. |
| **Gate 2: Hotel Experience** | **SHOULD HAVE** | Katalog Fasilitas (`facilities`), Pusat Informasi & FAQ (`faqs`), serta *SmartRoom Service* (`room_services` & `room_service_orders`). | Tamu tidak dapat memesan layanan di luar status `CHECKED_IN`; tagihan layanan otomatis terakumulasi di detail booking. |
| **Gate 3: Conversion & Polish** | **COULD HAVE** | Sistem Kode Promo (`promos`), Halaman Cetak Invoice Digital (`FR-INVOICE-01`), & Export Laporan Keuangan CSV (`FR-REPORT-02`). | Promo kadaluarsa/habis kuota tertolak di *backend*; invoice mencerminkan kalkulasi akurat; file CSV terunduh rapi. |
| **Tahap Berikutnya** | **WON'T HAVE (Now)** | OTP WhatsApp/Email, Payment Gateway Otomatis, Dynamic Pricing, Loyalty Tier. | Dicatat sebagai *roadmap* pengembangan versi 4.0. |

---

## 9. Matriks *Traceability* & Kriteria Penerimaan

| Area Modul | ID Requirement | Aturan Bisnis Terkait | Kriteria Penerimaan Utama (*Acceptance Criteria*) |
| :--- | :--- | :--- | :--- |
| **Autentikasi & User** | `FR-AUTH-01` s.d. `FR-USER-01` | `NFR-SEC-01`, `NFR-SEC-02` | Visitor dapat mendaftar; Guest dan Admin hanya mengakses halaman sesuai perannya; akun `INACTIVE` tertolak. |
| **Kamar & Ketersediaan** | `FR-ROOMTYPE-01` s.d. `FR-ROOM-03` | `BR-01`, `BR-02`, `BR-03`, `BR-04` | Sistem hanya menampilkan unit yang tersedia pada rentang tanggal terpilih dan mencegah bentrok jadwal. |
| **Fasilitas, Layanan & FAQ** | `FR-FACILITY-01` s.d. `FR-FAQ-01` | `BR-10` | Informasi fasilitas & FAQ tampil di halaman publik; pesanan *SmartRoom Service* hanya aktif saat `CHECKED_IN`. |
| **Promo & Booking** | `FR-PROMO-01` s.d. `FR-BOOK-03` | `BR-05`, `BR-06`, `BR-12` | Kode promo valid memotong total harga; pembatalan valid mengubah status ke `CANCELLED` dan mengembalikan kuota promo. |
| **Pembayaran & Operasional** | `FR-PAY-01` s.d. `FR-INVOICE-01` | `BR-07`, `BR-08`, `BR-09`, `BR-13` | Verifikasi Admin mengaktifkan status `CONFIRMED` & akses *Invoice*; *Check-out* otomatis mengubah kamar jadi `DIRTY`. |
| **Ulasan & Pelaporan** | `FR-REVIEW-01` s.d. `FR-REPORT-02` | `BR-11` | Guest yang sudah `CHECKED_OUT` dapat memberi 1 ulasan; Admin dapat melihat ringkasan dan mengunduh laporan `.csv`. |
