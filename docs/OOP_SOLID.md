# Bukti OOP dan SOLID pada backend

Backend FastAPI ditulis dengan SQLAlchemy 2.0 typed mapping, Pydantic v2, dan Python 3.x. Struktur layer:

```text
app/domain        entitas, value object, state, rule, port (tanpa HTTP/SQL)
app/application   service use-case (orchestration)
app/infrastructure SQLAlchemy repository, UoW, clock, hash, JWT, storage
app/api/v1        router, schema Pydantic, serializer, dependency injection
app/core          config, exception, composition root
```

## 1. Empat pilar OOP

| Pilar | Bukti di kode | Penjelasan |
|---|---|---|
| Encapsulation | `app/domain/entities/booking.py`: `_status` adalah kolom privat dengan `@property status` tanpa setter; transisi hanya lewat `confirm()`, `check_in()`, `check_out()`, `cancel()`. `app/domain/entities/user.py`: `_role`, `_status`; `app/domain/entities/room.py`: `_status` dengan `mark_clean()/mark_dirty()`. | Status tidak bisa diubah sembarangan dari router/service. State machine dipaksa lewat metode entitas. Value object `DateRange`, `Money`, `Email`, `Rating` memakai `@dataclass(frozen=True, slots=True)`. |
| Inheritance | `User → Guest, Admin` (single-table inheritance dengan discriminator `role`); `BookingState → PendingPayment/Confirmed/CheckedIn/CheckedOut/Cancelled`; `PaymentMethod → BankTransfer/Ewallet/Cash`; `BookingRule → BR-01..BR-04`; `I*Repository`, `UnitOfWork`, `Clock`, `FileStorage`, `PasswordHasher`, `TokenService` sebagai ABC. | Subclass mewarisi kontrak dan contract class variable (`code`, `label`, `permissions`, `home_path`). Tidak ada duplikasi kolom untuk role. |
| Polymorphism | `state_for(status)` mengembalikan concrete `BookingState`; `method_for(code)` mengembalikan concrete `PaymentMethod`; `BookingValidator` memanggil `rule.check(ctx)` tanpa mengecek tipe rule; serializer memanggil `booking.state`. | Perilaku dipilih oleh objek, bukan `if/elif` di service. Contoh: CASH tidak butuh bukti, transfer dan e-wallet butuh bukti, masing-masing menghasilkan instruksi berbeda dari konfigurasi. |
| Abstraction | `app/domain/ports/repositories.py` dan `app/domain/ports/services.py` mendefinisikan antarmuka (`I*Repository`, `IBookingReader`, `IBookingWriter`, `UnitOfWork`, `Clock`, `FileStorage`, `PasswordHasher`, `TokenService`, `PaymentVerifier`); `app/domain/payment_methods/base.py` mendefinisikan `PaymentConfig`; `app/core/container.py` satu-satunya composition root; router hanya menerima service/port lewat `Depends`. | Service tidak mengetahui SQLAlchemy, JWT, argon2, filesystem, atau `datetime.now()`. Semua waktu lewat `Clock`, semua tulis lewat `UnitOfWork`, verifikasi pembayaran lewat `PaymentVerifierDep`. |

Contoh encapsulation dan polymorphism dalam satu alur:

```python
# app/domain/entities/booking.py
def check_in(self, now: datetime, room: Room) -> None:
    ok, reason = self.state.can_check_in(self, now.date(), room)
    if not ok:
        raise BusinessRuleViolation(reason)
    self._status = CheckedInState.code.value
    self.checked_in_at = now
```

`self.state` berasal dari registry state; aturan tanggal dan kondisi kamar milik concrete state, bukan `BookingService`.

## 2. Prinsip SOLID

| Prinsip | Penerapan | Bukti |
|---|---|---|
| SRP | `AuthService` hanya autentikasi; `CatalogService` katalog; `BookingService` reservasi/check-in/out; `PaymentService` submit/verify; `ReviewService` ulasan; `ReportService`/`UserService` laporan dan pengguna. Repository hanya persistensi per agregat; router hanya HTTP; serializer hanya mapping ORM → DTO. | Satu file per tanggung jawab di `app/application/services/` dan `app/api/v1/routers/`. `test_acceptance.py` menguji tiap use-case terpisah. |
| OCP | Menambah aturan booking = menambah kelas `BookingRule` dan memasukkannya ke daftar `BookingValidator`; menambah state = kelas `BookingState` baru + registry; menambah metode bayar = kelas `PaymentMethod` baru + registry. Service tidak diubah. | `app/domain/rules/booking_rules.py` memuat komentar dan implementasi pola; `test_validator_menjalankan_semua_aturan_yang_diinjeksi`, `test_lsp_rule_dapat_disubstitusikan`, `test_semua_state_dapat_disubstitusikan`, `test_metode_pembayaran_polimorfik`. |
| LSP | Setiap state mengimplementasikan seluruh kontrak `BookingState` dengan return `(bool, str)`; setiap rule memiliki `code`, `message`, `check()`; repository mematuhi `I*Repository`; `PaymentService` mengimplementasikan `PaymentVerifier`; `Admin` dan `Guest` sama-sama `User` dengan `permissions` dan `home_path` polimorfik (`Admin.deactivate()` secara eksplisit menolak sesuai D-01). | `test_semua_state_dapat_disubstitusikan`, `test_lsp_rule_dapat_disubstitusikan`, `test_semua_port_repository_adalah_abc`, `test_repo_kontrak_add_dan_get`, `test_user_polimorfik_dan_enkapsulasi_room`, `test_payment_service_mengimplementasikan_payment_verifier`; test FR-USER menolak perubahan status Admin dengan 409. |
| ISP | `IBookingReader` (query) dipisah dari `IBookingWriter` (tulis); port `Clock`, `FileStorage`, `PasswordHasher`, `TokenService` kecil dan fokus; `UnitOfWork` mengekspos repository yang dipakai service. | `app/domain/ports/repositories.py` baris 83–118; `test_semua_port_repository_adalah_abc`. |
| DIP | Service bergantung pada ABC (`UnitOfWork`, `Clock`, `FileStorage`, dll.), bukan kelas konkret. `Container` di `app/core/container.py` memilih implementasi. FastAPI mendeklarasikan dependensi lewat `Depends` dan test meng-override `get_session_factory`. | `BookingService.__init__(uow_factory, clock)`, `PaymentService.__init__(uow_factory, storage, clock, settings)`; `app/api/v1/deps.py`; `tests/integration/conftest.py` mengganti session factory tanpa mengubah aplikasi. |

## 3. State machine dan transaksi

- Status Booking: `PENDING_PAYMENT → CONFIRMED → CHECKED_IN → CHECKED_OUT`; `PENDING_PAYMENT/CONFIRMED → CANCELLED`. Semua transisi lain ditolak dengan pesan Bahasa Indonesia.
- Status Payment: `UNPAID → PENDING_VERIFICATION → VERIFIED | REJECTED`; `REJECTED → PENDING_VERIFICATION` saat submit ulang. `UNSET` hanya metode awal, bukan pilihan Guest.
- Setiap mutasi memakai `with self._uow_factory() as uow`: commit saat blok selesai, rollback saat exception (`app/infrastructure/db/uow.py`).
- `BookingService.create()` mengunci Room dengan `SELECT … FOR UPDATE` sebelum cek overlap; test konkurensi memakai dua thread terhadap PostgreSQL nyata.
- `Payment.verify()` mengubah Payment dan Booking dalam satu UoW yang sama; tidak ada status `CONFIRMED` tanpa Payment `VERIFIED`.

## 4. Batasan yang disengaja

- Entitas domain dan ORM adalah satu kelas agar status privat bisa dipetakan persis ke Lampiran A SRS. Abstract repository tetap menjaga service tidak bergantung pada SQLAlchemy.
- `BookingService.create()` mengimpor `Payment` secara lokal untuk memutus siklus import relasi bidirectional; ini bukan penempatan logika bisnis di lapisan infrastruktur.
- Pom `datetime.now()` tidak dipakai di service; seluruh waktu berasal dari `HotelClock` dengan zona `Asia/Jakarta` (D-14).
- Frontend memakai komponen dan hook React; prinsip OOP/SOLID pada dokumen ini secara khusus membuktikan sisi backend seperti yang diminta SRS.
