## **SOFTWARE REQUIREMENTS SPECIFICATION** 

## **HOTEL MANAGEMENT SYSTEM** 

# **1. Pendahuluan** 

### **1.1 Tujuan Dokumen** 

SRS ini mendefinisikan kebutuhan fungsional dan non-fungsional Hotel Management System sebagai acuan bersama bagi tim pengembang, penguji, dan pihak yang melakukan review proyek. Dokumen digunakan untuk memastikan bahwa seluruh anggota memiliki pemahaman yang sama mengenai ruang lingkup, perilaku, aturan, dan kriteria penerimaan sistem. 

### **1.2 Tujuan Sistem** 

1. Menyediakan pengelolaan informasi kamar dan tipe kamar secara terstruktur. 

2. Memfasilitasi proses reservasi tamu dari pemilihan kamar sampai konfirmasi pemesanan. 

3. Mencatat dan mengelola pembayaran yang berkaitan dengan reservasi. 

4. Mendukung proses operasional check-in dan check-out. 

5. Menyediakan riwayat reservasi bagi Guest. 

6. Memungkinkan Guest memberikan ulasan setelah menyelesaikan masa menginap. 

7. Menyediakan informasi dan laporan dasar yang dibutuhkan Admin untuk operasional hotel. 

### **1.3 Ruang Lingkup** 

1. MVP mencakup pengunjung, akun Guest dan Admin, pengelolaan tipe kamar, pengelolaan unit kamar, ketersediaan kamar, reservasi, pembayaran dan verifikasi pembayaran, check-in, check-out, riwayat reservasi, ulasan, serta laporan dasar. 

### **1.4 Di Luar Ruang Lingkup MVP** 

1. OTP melalui email atau WhatsApp. 

2. Integrasi payment gateway dan verifikasi pembayaran otomatis. 

3. Integrasi WhatsApp dan notifikasi email otomatis. 

4. Reschedule otomatis dan mekanisme refund lanjutan. 

5. QR/e-voucher sebagai mekanisme utama kedatangan. 

6. Program loyalty point dan membership tier. 

7. Dynamic pricing kompleks berdasarkan weekend/peak season. 

8. Analitik lanjutan dan forecasting. 

Fitur-fitur tersebut tidak dianggap tidak berguna. Fitur tersebut ditempatkan sebagai kandidat pengembangan berikutnya agar MVP dapat diselesaikan dengan ruang lingkup yang terkendali. 

### **1.5 Definisi Dan Istilah** 

|**Istilah**|**Definisi**|
|---|---|
|Visitor|Pengunjung yang belum memiliki sesi akun dan<br>hanya mengakses informasi publik.|
|User|Istilah umum untuk pengguna sistem.|
|Guest|Pengguna terdaftar yang melakukan aktivitas<br>sebagai tamu hotel.|
|Admin|Pengguna yang memiliki wewenang untuk<br>mengelola data dan operasional hotel.|
|Room Type|Kategori kamar seperti Standard, Deluxe, atau<br>Suite.|
|Room|Unit kamar fisik yang memiliki nomor kamar<br>dan termasuk dalam satu Room Type.|
|Booking|Data reservasi yang dibuat Guest untuk periode<br>menginap tertentu.|
|Payment|Data pembayaran yang berkaitan dengan suatu<br>Booking.|
|Check-in|Proses konfirmasi kedatangan dan dimulainya<br>masa menginap.|
|Check-out|Proses konfirmasi berakhirnya masa menginap.|
|Review|Ulasan dan rating yang diberikan Guest setelah<br>menyelesaikan masa menginap.|



## **1. Deskripsi Umum Sistem** 

### **2.1 Perspektif Produk** 

Hotel Management System merupakan sistem terintegrasi untuk mendukung alur utama operasional reservasi hotel. Sistem memiliki dua kelompok pengguna terautentikasi utama, yaitu Guest dan Admin, serta Visitor sebagai pengunjung publik. 

### **2.2 Aktor Sistem** 

|**Aktor**|**Deskripsi**|**Akses Utama**|
|---|---|---|
|Visitor|Pengunjung yang belum login.|Informasi publik, tipe kamar,<br>informasi hotel, registrasi,<br>login.|
|Guest|Pengguna terdaftar yang<br>melakukan reservasi.|Kamar, availability, booking,<br>pembayaran, riwayat, review.|
|Admin|Pengelola sistem dan<br>operasional hotel.|User, kamar, booking,<br>payment, check-in/out, laporan.|



### **2.3 Alur Utama Sistem** 

Alur utama MVP ditetapkan sebagai berikut: 

Visitor → Register/Login → Melihat Kamar → Booking → Pembayaran → Verifikasi → Check-in → Menginap → Check-out → Review 

### **2.4 Asumsi** 

- Hotel memiliki daftar tipe kamar dan unit kamar yang dapat dikelola Admin. 

- Setiap unit kamar memiliki nomor unik. 

- Guest harus memiliki akun sebelum membuat Booking. 

- Satu Booking berkaitan dengan satu Guest dan satu unit kamar pada MVP. 

- Pembayaran untuk MVP dapat diverifikasi oleh Admin berdasarkan data atau bukti pembayaran yang diberikan Guest. 

- Review hanya dapat diberikan setelah Guest menyelesaikan proses check-out. 

### **2.5 Batasan** 

- MVP berfokus pada satu hotel dan satu lingkungan operasional hotel. 

- MVP tidak mendefinisikan integrasi pihak ketiga sebagai kebutuhan wajib. 

- Aturan pajak, refund, reschedule, dan promo kompleks belum menjadi bagian inti MVP. 

- SRS ini mendefinisikan perilaku sistem, bukan rancangan implementasi teknis.\ 

### **3. Kebutuhan Fungsional** 

Setiap requirement berikut ditulis agar dapat diuji. Format umum meliputi ID, nama, aktor, tujuan, input, proses, output, precondition, postcondition, dan alur alternatif bila diperlukan. 

#### **a. FR-AUTH-01 - Registrasi Akun** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Visitor|
|Tujuan|Membuat akun Guest baru.|
|Input|Nama lengkap, email, nomor telepon, password.|
|Proses|Sistem memvalidasi data wajib. Sistem memeriksa keunikan<br>email. Sistem membuat akun.|
|Precondition|Akun dengan email tersebut belum terdaftar.|
|Output|Akun Guest berhasil dibuat.|
|Postcondition|Akun Guest berhasil dibuat.|
|Alternative/Exception Flow|Jika email sudah terdaftar atau data tidak valid, sistem<br>menolak registrasi dan menampilkan alasan.|



#### **b. FR-AUTH-02 - Login** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest/Admin|
|Tujuan|Mengakses fungsi sesuai hak akses.|
|Input|Email, password.|
|Proses|Sistem memvalidasi kredensial. Sistem menentukan hak akses<br>berdasarkan peran.|
|Precondition|Akun terdaftar dan aktif.|
|Output|Pengguna masuk ke area sesuai perannya.|
|Postcondition|Pengguna masuk ke area sesuai perannya.|
|Alternative/Exception Flow|Jika kredensial salah atau akun nonaktif, akses ditolak.|



#### **c. FR-AUTH-03 - Logout** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest/Admin|
|Tujuan|Mengakhiri sesi pengguna.|
|Input|Tidak ada input langsung.|
|Proses|Sistem mengakhiri sesi aktif.|
|Precondition|Pengguna sedang login.|
|Output|Sesi pengguna berakhir.|
|Postcondition|Sesi pengguna berakhir.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **d. FR-USER-01 - Melihat Daftar Pengguna** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Melihat akun Guest yang terdaftar.|
|Input|Tidak ada input langsung.|
|Proses|Sistem menampilkan daftar pengguna sesuai kewenangan<br>Admin.|
|Precondition|Admin sudah login.|
|Output|Daftar pengguna ditampilkan.|
|Postcondition|Daftar pengguna ditampilkan.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **e. FR-USER-02 - Mengaktifkan/Menonaktifkan Pengguna** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Mengelola status akun Guest.|
|Input|Identitas pengguna, status baru.|
|Proses|Admin memilih pengguna. Admin mengubah status. Sistem<br>menyimpan perubahan.|
|Precondition|Admin sudah login.|
|Output|Status akun berubah.|
|Postcondition|Status akun berubah.|
|Alternative/Exception Flow|Akun yang dinonaktifkan tidak dapat melakukan login.|



#### **f. FR-ROOMTYPE-01 - Membuat Tipe Kamar** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Menambahkan kategori kamar.|
|Input|Nama, deskripsi, kapasitas, harga per malam.|
|Proses|Sistem memvalidasi data. Sistem menyimpan tipe kamar.|
|Precondition|Admin sudah login.|
|Output|Room Type tersedia untuk digunakan.|
|Postcondition|Room Type tersedia untuk digunakan.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **g. FR-ROOMTYPE-02 - Mengelola Tipe Kamar** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Melihat, mengubah, atau menghapus data tipe kamar.|
|Input|Identitas dan data Room Type.|
|Proses|Sistem menampilkan data. Admin dapat memperbarui data.<br>Sistem memvalidasi penghapusan terhadap data yang masih<br>digunakan.|
|Precondition|Admin sudah login.|
|Output|Data Room Type sesuai perubahan yang valid.|
|Postcondition|Data Room Type sesuai perubahan yang valid.|
|Alternative/Exception Flow|Penghapusan ditolak jika masih memiliki keterkaitan dengan data<br>yang tidak boleh terputus.|



#### **h. FR-ROOM-01 - Mengelola Unit Kamar** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Menambah, melihat, mengubah, dan menghapus unit kamar.|
|Input|Nomor kamar, Room Type, status kamar.|
|Proses|Sistem memvalidasi nomor kamar. Sistem menyimpan atau<br>memperbarui data.|
|Precondition|Admin sudah login.|
|Output|Data Room tersimpan atau diperbarui.|
|Postcondition|Data Room tersimpan atau diperbarui.|
|Alternative/Exception Flow|Nomor kamar yang sudah digunakan tidak boleh diduplikasi.|



#### **i. FR-ROOM-02 - Melihat Ketersediaan Kamar** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Visitor/Guest|
|Tujuan|Mengetahui kamar yang dapat dipesan pada periode tertentu.|
|Input|Tanggal check-in, tanggal check-out.|
|Proses|Sistem memeriksa periode booking yang sudah ada dan kondisi<br>unit kamar. Sistem menampilkan kamar yang memenuhi syarat.|
|Precondition|Tanggal valid.|
|Output|Daftar kamar yang tersedia ditampilkan.|
|Postcondition|Daftar kamar yang tersedia ditampilkan.|
|Alternative/Exception Flow|Jika tidak ada kamar tersedia, sistem menampilkan informasi<br>bahwa kamar tidak tersedia.|



#### **j. FR-BOOK-01 - Membuat Booking** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest|
|Tujuan|Membuat reservasi kamar.|
|Input|Room, tanggal check-in, tanggal check-out, jumlah tamu.|
|Proses|Sistem memvalidasi tanggal dan kapasitas. Sistem memeriksa<br>availability. Sistem menghitung total. Sistem membuat Booking.|
|Precondition|Guest login; tanggal valid; kamar tersedia.|
|Output|Booking dibuat dengan status pembayaran yang sesuai.|
|Postcondition|Booking dibuat dengan status pembayaran yang sesuai.|
|Alternative/Exception Flow|Jika kamar tidak tersedia atau data tidak valid, Booking tidak<br>dibuat.|



#### **J. FR-BOOK-02 - Melihat Detail Booking** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest/Admin|
|Tujuan|Melihat informasi reservasi.|
|Input|Identitas Booking.|
|Proses|Sistem mengambil dan menampilkan detail Booking sesuai hak<br>akses.|
|Precondition|Booking tersedia dan pengguna berwenang.|
|Output|Detail Booking ditampilkan.|
|Postcondition|Detail Booking ditampilkan.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **k. FR-BOOK-03 - Melihat Riwayat Booking** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest|
|Tujuan|Melihat Booking miliknya.|
|Input|Tidak ada input langsung.|
|Proses|Sistem menampilkan daftar Booking milik Guest berdasarkan<br>status atau waktu.|
|Precondition|Guest login.|
|Output|Riwayat ditampilkan.|
|Postcondition|Riwayat ditampilkan.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **l. FR-BOOK-04 - Membatalkan Booking** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest|
|Tujuan|Membatalkan Booking yang memenuhi aturan pembatalan.|
|Input|Identitas Booking.|
|Proses|Sistem memeriksa status dan aturan pembatalan. Sistem<br>mengubah status Booking jika memenuhi syarat.|
|Precondition|Guest memiliki Booking yang dapat dibatalkan.|
|Output|Booking berstatus Cancelled.|
|Postcondition|Booking berstatus Cancelled.|
|Alternative/Exception Flow|Jika Booking sudah tidak dapat dibatalkan, sistem menolak<br>permintaan.|



#### **m. FR-PAY-01 - Mencatat Pembayaran** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest|
|Tujuan|Mengirimkan informasi pembayaran untuk Booking.|
|Input|Booking, metode pembayaran, bukti pembayaran jika diperlukan.|
|Proses|Sistem menerima data pembayaran. Sistem mengaitkan Payment<br>dengan Booking.|
|Precondition|Booking dibuat dan dapat dibayar.|
|Output|Payment tercatat.|
|Postcondition|Payment tercatat.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



#### **n. FR-PAY-02 - Memverifikasi Pembayaran** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Memastikan pembayaran Booking.|
|Input|Identitas Payment, keputusan verifikasi.|
|Proses|Admin melihat data/bukti. Admin menyetujui atau menolak.<br>Sistem memperbarui status Payment dan Booking sesuai hasil.|
|Precondition|Admin login; Payment tersedia untuk diverifikasi.|
|Output|Status Payment dan Booking diperbarui.|
|Postcondition|Status Payment dan Booking diperbarui.|
|Alternative/Exception Flow|Payment yang ditolak tidak boleh membuat Booking menjadi<br>Confirmed.|



#### **O. FR-CHECKIN-01 - Check-in** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Mencatat kedatangan Guest.|
|Input|Identitas Booking.|
|Proses|Sistem memeriksa Booking sudah dikonfirmasi dan memenuhi<br>syarat. Admin melakukan check-in. Sistem mencatat waktu dan<br>perubahan status.|
|Precondition|Booking Confirmed dan memenuhi aturan check-in.|
|Output|Booking menjadi Checked-in.|
|Postcondition|Booking menjadi Checked-in.|
|Alternative/Exception Flow|Jika Booking belum memenuhi syarat, check-in ditolak.|



#### **P. FR-CHECKOUT-01 - Check-out** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Mencatat Guest selesai menginap.|
|Input|Identitas Booking.|
|Proses|Sistem memeriksa Booking sedang Checked-in. Admin<br>melakukan check-out. Sistem mencatat waktu dan perubahan<br>status.|
|Precondition|Booking Checked-in.|
|Output|Booking menjadi Checked-out dan kondisi kamar diperbarui<br>sesuai aturan operasional.|
|Postcondition|Booking menjadi Checked-out dan kondisi kamar diperbarui<br>sesuai aturan operasional.|
|Alternative/Exception Flow|Jika Booking belum check-in, check-out ditolak.|



#### **Q. FR-REVIEW-01 - Memberikan Review** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Guest|
|Tujuan|Memberikan penilaian setelah menginap.|
|Input|Rating 1–5, komentar.|
|Proses|Sistem memeriksa kelayakan Guest. Sistem menyimpan review.|
|Precondition|Guest memiliki Booking yang sudah Checked-out dan belum<br>memiliki review untuk Booking tersebut.|
|Output|Review tersimpan.|
|Postcondition|Review tersimpan.|
|Alternative/Exception Flow|Review sebelum check-out atau review kedua untuk Booking<br>yang sama ditolak.|



#### **R. FR-REPORT-01 - Melihat Laporan Dasar** 

|**Atribut**|**Spesifikasi**|
|---|---|
|Actor|Admin|
|Tujuan|Melihat ringkasan operasional.|
|Input|Tidak ada input langsung.|
|Proses|Sistem menghitung dan menampilkan ringkasan Booking,<br>pembayaran terverifikasi, dan kondisi kamar.|
|Precondition|Admin login.|
|Output|Laporan dasar ditampilkan.|
|Postcondition|Laporan dasar ditampilkan.|
|Alternative/Exception Flow|Tidak ada alur alternatif khusus yang ditetapkan.|



### **4. Kebutuhan Non-Fungsional** 

|**ID**|**Kategori / Nama**|**Requirement**|
|---|---|---|
|NFR-SEC-01|Keamanan Password|Password pengguna tidak boleh disimpan atau<br>ditampilkan sebagai teks biasa.|
|NFR-SEC-02|Kontrol Akses|Fungsi Admin hanya dapat diakses oleh<br>pengguna yang memiliki hak Admin.|
|NFR-SEC-03|Privasi Data|Guest hanya dapat melihat dan mengelola data<br>reservasi yang menjadi kewenangannya.|
|NFR-PERF-01|Kinerja|Halaman utama dan pencarian kamar ditargetkan<br>dapat diproses dalam waktu kurang dari 2 detik<br>pada kondisi pengujian yang ditentukan.|
|NFR-REL-01|Keandalan Data|Sistem harus menjaga konsistensi data Booking,<br>Payment, Room, dan Review.|
|NFR-USE-01|Kemudahan<br>Penggunaan|Alur utama reservasi harus dapat dilakukan tanpa<br>memerlukan pengetahuan teknis dari pengguna.|
|NFR-USE-02|Validasi Input|Sistem harus memberikan pesan yang jelas ketika<br>input tidak valid.|
|NFR-MAIN-01|Maintainability|Requirement dan aturan bisnis harus<br>terdokumentasi agar perubahan berikutnya dapat<br>dilakukan secara terkontrol.|
|NFR-COMP-01|Kompatibilitas|Antarmuka harus dapat digunakan pada<br>peramban modern pada perangkat desktop dan<br>mobile.|



### **5. Aturan Bisnis** 

|**ID**|**Aturan**|
|---|---|
|BR-01|Tanggal check-out harus lebih besar daripada tanggal check-in.|
|BR-02|Jumlah tamu tidak boleh melebihi kapasitas Room Type yang dipilih.|
|BR-03|Kamar dalam kondisi Maintenance tidak dapat digunakan untuk reservasi.|
|BR-04|Satu unit kamar tidak boleh digunakan oleh dua Booking yang periode<br>menginapnya saling bertumpang tindih.|
|BR-05|Booking harus memiliki data Payment yang terkait.|
|BR-06|Booking belum dapat berstatus Confirmed sebelum pembayaran memenuhi<br>aturan verifikasi.|
|BR-07|Check-in hanya dapat dilakukan terhadap Booking yang telah memenuhi<br>syarat konfirmasi.|
|BR-08|Check-out hanya dapat dilakukan terhadap Booking yang telah Check-in.|
|BR-09|Review hanya dapat diberikan setelah Booking berstatus Checked-out.|
|BR-10|Satu Booking hanya dapat memiliki satu Review.|
|BR-11|Guest hanya dapat melihat Booking yang menjadi miliknya.|
|BR-12|Nomor kamar harus unik.|



### **6. Kebutuhan Data** 

|**Entitas**|**Data Utama**|**Relasi Konseptual**|
|---|---|---|
|User|Identitas, email, telepon, kredensial,<br>peran, status.|Dapat berperan sebagai Guest<br>atau Admin.|
|Room Type|Nama, deskripsi, kapasitas, harga.|Memiliki<br>satu<br>atau<br>lebih<br>Room.|
|Room|Nomor kamar, status, Room Type.|Termasuk dalam satu Room<br>Type dan dapat terkait dengan<br>Booking.|
|Booking|Guest, Room, tanggal, jumlah tamu,<br>status, total.|Dimiliki Guest dan terkait<br>dengan Payment serta Review.|
|Payment|Booking, metode, nominal, bukti,<br>status verifikasi.|Terkait dengan satu Booking.|
|Review|Booking, Guest, rating, komentar,<br>waktu.|Berasal dari Booking yang<br>telah selesai.|



Detail struktur penyimpanan data, atribut teknis, kunci, dan implementasi basis data belum ditetapkan dalam SRS ini. Detail tersebut menjadi bagian dari tahap perancangan setelah requirement disepakati. 

### **7. Batasan Sistem** 

- MVP berfokus pada proses inti satu hotel. 

- Sistem harus menjaga pemisahan kewenangan antara Guest dan Admin. 

- MVP tidak bergantung pada layanan eksternal sebagai syarat agar alur inti dapat berjalan. 

- Kebijakan pembatalan, refund, pajak, dan promo lanjutan harus ditentukan secara eksplisit sebelum fitur tersebut dikembangkan. 

- Requirement baru yang memengaruhi alur Booking harus ditinjau terhadap requirement, aturan bisnis, dan test scenario yang sudah ada. 

### **8. Kriteria Penerimaan MVP** 

|**ID**|**Area**|**Kriteria Penerimaan**|
|---|---|---|
|AC-01|Akun|Visitor dapat membuat akun dan Guest/Admin dapat<br>login sesuai hak akses.|
|AC-02|Room|Admin dapat mengelola Room Type dan Room serta<br>melihat kondisi kamar.|
|AC-03|Availability|Sistem tidak menawarkan unit kamar yang periode<br>pemesanannya bertabrakan.|
|AC-04|Booking|Guest dapat membuat Booking valid dan melihat<br>riwayatnya.|
|AC-05|Payment|Guest dapat mengirim data pembayaran dan Admin<br>dapat memverifikasi atau menolak.|
|AC-06|Check-in|Admin dapat melakukan check-in terhadap Booking<br>yang memenuhi syarat.|
|AC-07|Check-out|Admin dapat melakukan check-out terhadap Booking<br>yang sedang menginap.|
|AC-08|Review|Guest yang sudah check-out dapat memberikan satu<br>Review.|
|AC-09|Authorization|Guest tidak dapat mengakses fungsi Admin atau<br>melihat Booking Guest lain.|
|AC-10|Reporting|Admin dapat melihat laporan dasar Booking,<br>pembayaran terverifikasi, dan kondisi kamar.|



|AC-11|End-to-End|Satu skenario lengkap dari registrasi sampai review|
|---|---|---|
|||dapat diselesaikan tanpa proses manual di luar sistem|
|||selain aktivitas pembayaran yang memang ditetapkan|
|||dalam MVP.|



### **9. Definisi Status Utama** 

Untuk menghindari konflik antar status, status Booking dan kondisi Room diperlakukan sebagai konsep yang berbeda. 

|**Objek**|**Status MVP**|**Makna**|
|---|---|---|
|Booking|PENDING_PAYMENT|Booking dibuat tetapi pembayaran belum<br>memenuhi syarat konfirmasi.|
|Booking|CONFIRMED|Booking<br>telah<br>dikonfirmasi<br>setelah<br>pembayaran memenuhi aturan.|
|Booking|CHECKED_IN|Guest telah melakukan check-in.|
|Booking|CHECKED_OUT|Guest<br>telah<br>menyelesaikan<br>masa<br>menginap.|
|Booking|CANCELLED|Booking dibatalkan sesuai aturan.|
|Payment|UNPAID|Belum ada pembayaran yang memenuhi<br>syarat.|
|Payment|PENDING_VERIFICATION|Pembayaran<br>menunggu<br>pemeriksaan<br>Admin.|
|Payment|VERIFIED|Pembayaran telah diverifikasi.|
|Payment|REJECTED|Pembayaran ditolak.|



|Room|CLEAN|Kamar siap secara kondisi operasional.|
|---|---|---|
|Room|DIRTY|Kamar membutuhkan pembersihan setelah<br>penggunaan.|
|Room|MAINTENANCE|Kamar tidak dapat digunakan karena<br>pemeliharaan.|



### **10. Prioritas dan Pengembangan Lanjutan** 

|**Prioritas**|**Fitur**|
|---|---|
|MUST HAVE - MVP|Authentication, user management dasar, Room Type, Room,<br>availability, Booking, Payment verification, Check-in, Check-out,<br>Review, laporan dasar.|
|SHOULD HAVE - Tahap<br>berikutnya|Add-on Service, Promo Voucher, Pre Check-in, Review<br>Moderation, Audit Log, Customer Care.|
|FUTURE|OTP, payment gateway, WhatsApp, email notification,<br>reschedule, advanced refund, QR/e-voucher, loyalty point,<br>membership tier, dynamic pricing.|



### **11. Traceability Sederhana** 

Setiap requirement harus dapat ditelusuri ke use case dan test case. Pemetaan lengkap dibuat setelah use case dan test plan difinalisasi. 

|**Area**|**Requirement**|**Use Case Terkait**|**Test Area**|
|---|---|---|---|
|Authentication|FR-AUTH-01 s.d.<br>FR-AUTH-03|Register, Login, Logout|Register/Login|
|Room|FR-ROOMTYPE-01<br>s.d. FR-ROOM-02|Manage Room, Check<br>Availability|Room<br>CRUD/Availability|
|Booking|FR-BOOK-01 s.d.<br>FR-BOOK-04|Create/View/Cancel<br>Booking|Booking/Overlap|
|Payment|FR-PAY-01 s.d.<br>FR-PAY-02|Submit/Verify Payment|Payment|
|Operations|FR-CHECKIN-01 s.d.<br>FR-CHECKOUT-01|Check-in/Check-out|Operational flow|
|Review|FR-REVIEW-01|Submit Review|Review eligibility|
|Reporting|FR-REPORT-01|View Report|Report accuracy|





### **a. Lampiran A - Ringkasan Alur MVP** 

Visitor → Register/Login → Melihat Kamar → Memilih Periode → Sistem Memeriksa Availability → Membuat Booking → Pembayaran → Verifikasi Admin → Confirmed → 

Check-in → Menginap → Check-out → Review 

### **1. Daftar Tabel MVP** 

- users 

- room_types 

- rooms 

- bookings 

- payments 

- reviews 

### **2. Tabel users** 

Menyimpan data akun Guest dan Admin. Peran dibedakan melalui kolom role. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID unik pengguna|
|name|VARCHAR(100)|-|NO|Nama pengguna|
|email|VARCHAR(150)|UNIQUE|NO|Email login|
|phone|VARCHAR(20)|-|YES|Nomor telepon|
|password|VARCHAR(255)|-|NO|Password ter-hash|
|role|VARCHAR(20)|-|NO|GUEST atau ADMIN|
|status|VARCHAR(20)|-|NO|ACTIVE atau<br>INACTIVE|
|created_at|DATETIME|-|NO|Waktu akun dibuat|



### **3. Tabel room_types** 

Menyimpan jenis kamar dan harga dasar per malam. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID tipe kamar|
|name|VARCHAR(100)|UNIQUE|NO|Nama tipe kamar|
|description|TEXT|-|YES|Deskripsi|
|capacity|INT|-|NO|Kapasitas maksimum|
|price_per_night|DECIMAL(12,2)|-|NO|Harga per malam|



### **4. Tabel rooms** 

Menyimpan kamar fisik. Setiap kamar memiliki satu tipe kamar. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID kamar|
|room_type_id|BIGINT|FK|NO|→ room_types.id|
|room_number|VARCHAR(20)|UNIQUE|NO|Nomor kamar|
|status|VARCHAR(20)|-|NO|CLEAN, DIRTY, atau<br>MAINTENANCE|



### **5. Tabel bookings** 

Menyimpan transaksi reservasi dan menjadi pusat hubungan transaksi. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID booking|
|guest_id|BIGINT|FK|NO|→ users.id (Guest)|
|room_id|BIGINT|FK|NO|→rooms.id|
|check_in_date|DATE|-|NO|Tanggal check-in|
|check_out_date|DATE|-|NO|Tanggal check-out|
|guest_count|INT|-|NO|Jumlah tamu|
|status|VARCHAR(30)|-|NO|PENDING_PAYMEN<br>T / CONFIRMED /<br>CHECKED_IN /<br>CHECKED_OUT /<br>CANCELLED|
|total_amount|DECIMAL(12,2)|-|NO|Total biaya|
|created_at|DATETIME|-|NO|Waktu booking dibuat|



### **6. Tabel payments** 

Menyimpan pembayaran. Pada MVP, pembayaran diverifikasi secara manual oleh Admin. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID pembayaran|
|booking_id|BIGINT|FK, UNIQUE|NO|→bookings.id|
|amount|DECIMAL(12,2)|-|NO|Jumlah pembayaran|
|method|VARCHAR(30)|-|NO|Metode pembayaran|
|proof|VARCHAR(255)|-|YES|File buktitransfer|
|status|VARCHAR(30)|-|NO|UNPAID /<br>PENDING_VERIFIC<br>ATION / VERIFIED /<br>REJECTED|
|verified_at|DATETIME|-|YES|Waktu verifikasi|
|verified_by|BIGINT|FK|YES|→ users.id (Admin)|



### **7. Tabel reviews** 

Menyimpan ulasan setelah booking selesai. 

|**Kolom**|**Tipe Data**|**Key**|**Null**|**Keterangan**|
|---|---|---|---|---|
|id|BIGINT|PK|NO|ID review|
|booking_id|BIGINT|FK, UNIQUE|NO|→ bookings.id|
|guest_id|BIGINT|FK|NO|→users.id|
|rating|INT|-|NO|Nilai 1–5|
|comment|TEXT|-|YES|Komentar|
|created_at|DATETIME|-|NO|Waktu review dibuat|



### **8. Hubungan Relasi Antar Tabel** 

|**Relasi**|**Kardinalitas**|**Foreign Key**|**Makna**|
|---|---|---|---|
|users → bookings|1 : N|bookings.guest_id → users.id|Satu Guest dapat memiliki<br>banyak booking|
|room_types → rooms|1 : N|rooms.room_type_id →<br>room_types.id|Satu tipe memiliki banyak<br>kamar|
|rooms → bookings|1 : N|bookings.room_id →<br>rooms.id|Kamar dapat memiliki<br>banyak booking pada tanggal<br>berbeda|
|bookings → payments|1 : 1|payments.booking_id →<br>bookings.id|Satu booking memiliki satu<br>payment|
|users → payments|1 : N|payments.verified_by →<br>users.id|Satu Admin dapat<br>memverifikasi banyak<br>payment|
|bookings → reviews|1 : 0..1|reviews.booking_id →<br>bookings.id|Booking maksimal satu<br>review|
|users → reviews|1 : N|reviews.guest_id → users.id|Guest dapat membuat banyak<br>review|



