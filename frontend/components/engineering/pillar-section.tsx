import { CodeBlock, FileRef } from "@/components/engineering/neo-primitives";

type Pillar = {
  number: string;
  title: string;
  english: string;
  tone: string;
  definition: string;
  evidence: { file: string; text: string }[];
  snippet: { title: string; code: string };
  why: string;
};

const PILLARS: Pillar[] = [
  {
    number: "01",
    title: "Enkapsulasi",
    english: "Encapsulation",
    tone: "neo-bg-gold",
    definition:
      "State internal disembunyikan; yang dibuka hanya operasi yang menjaga invariant. Router dan service tidak bisa menulis status booking secara langsung.",
    evidence: [
      {
        file: "entities/booking.py",
        text: "Atribut _status bersifat internal. Properti status hanya membaca; perubahan harus lewat confirm(), check_in(), check_out(), atau cancel().",
      },
      {
        file: "entities/payment.py",
        text: "_status dan _method tidak diekspos sebagai field publik. submit(), verify(), dan reject() memeriksa transisi sebelum mengubah state.",
      },
      {
        file: "schemas/serializers.py",
        text: "user_out() memilih field secara eksplisit. Hash password tidak pernah masuk ke payload respons.",
      },
    ],
    snippet: {
      title: "app/domain/entities/booking.py",
      code: `class Booking(Entity):
    _status: Mapped[str] = mapped_column("status", String(30))

    @property
    def status(self) -> BookingStatus:
        return BookingStatus(self._status)

    def confirm(self, payment_status: str) -> None:
        ok, reason = self.state.can_confirm(self, payment_status)
        if not ok:
            raise BusinessRuleViolation(reason)
        self._status = ConfirmedState.code.value`,
    },
    why: "Karena satu-satunya jalan mengubah status adalah method yang memeriksa state saat ini, aturan pembatalan dan verifikasi tidak bisa dilewati oleh kode baru di router.",
  },
  {
    number: "02",
    title: "Abstraksi",
    english: "Abstraction",
    tone: "neo-bg-mint",
    definition:
      "Kontrak didefinisikan di domain, sementara detail teknis disembunyikan di balik antarmuka. Service berbicara tentang 'apa', bukan 'bagaimana'.",
    evidence: [
      {
        file: "booking_states/base.py",
        text: "BookingState(ABC) mendeklarasikan can_cancel(), can_confirm(), can_check_in(), can_check_out(), can_review(), dan can_receive_payment().",
      },
      {
        file: "payment_methods/base.py",
        text: "PaymentMethod(ABC) hanya mewajibkan instructions(); atribut code, label, dan requires_proof menjadi kontrak data.",
      },
      {
        file: "ports/services.py",
        text: "Clock, FileStorage, PasswordHasher, TokenService, PaymentVerifier, dan UnitOfWork adalah port yang dipakai service.",
      },
    ],
    snippet: {
      title: "app/domain/ports/services.py + booking_states/base.py",
      code: `class Clock(ABC):
    @abstractmethod
    def now(self) -> datetime: ...

    @abstractmethod
    def today(self) -> date: ...


class BookingState(ABC):
    @abstractmethod
    def can_cancel(self, booking: Booking, today: date) -> CheckResult: ...

    @abstractmethod
    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult: ...

    @abstractmethod
    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult: ...`,
    },
    why: "Service tidak bergantung pada jam sistem, folder lokal, atau Argon2. Tes dapat menyuntikkan FixedClock dan InMemoryRepository tanpa mengubah satu baris use case.",
  },
  {
    number: "03",
    title: "Pewarisan",
    english: "Inheritance",
    tone: "neo-bg-salmon",
    definition:
      "Dipakai hanya ketika hubungan is-a benar-benar ada. Guest dan Admin adalah User; setiap state booking adalah BookingState; setiap adapter adalah implementasi port.",
    evidence: [
      {
        file: "entities/user.py",
        text: "Single-table inheritance dengan discriminator _role. Guest dan Admin berbagi kolom users, tetapi punya permissions dan home_path sendiri.",
      },
      {
        file: "booking_states/",
        text: "Lima subclass: PendingPaymentState, ConfirmedState, CheckedInState, CheckedOutState, dan CancelledState.",
      },
      {
        file: "infrastructure/",
        text: "SqlAlchemyUnitOfWork(UnitOfWork), LocalFileStorage(FileStorage), HotelClock(Clock), Argon2PasswordHasher(PasswordHasher).",
      },
    ],
    snippet: {
      title: "app/domain/entities/user.py",
      code: `class User(Entity):
    __mapper_args__ = {
        "polymorphic_on": "_role",
        "polymorphic_identity": Role.USER.value,
    }

class Guest(User):
    permissions = PERMISSIONS_GUEST
    home_path = "/rooms"
    __mapper_args__ = {"polymorphic_identity": Role.GUEST.value}

class Admin(User):
    permissions = PERMISSIONS_ADMIN
    home_path = "/admin"
    __mapper_args__ = {"polymorphic_identity": Role.ADMIN.value}`,
    },
    why: "Satu query users dapat mengembalikan Guest atau Admin dengan perilaku berbeda, tanpa menduplikasi kolom dan relasi. Service tetap memakai komposisi, bukan mewarisi base service.",
  },
  {
    number: "04",
    title: "Polimorfisme",
    english: "Polymorphism",
    tone: "neo-bg-periwinkle",
    definition:
      "Satu pesan, banyak bentuk. Pemanggil memakai kontrak yang sama tanpa perlu tahu kelas konkret yang sedang bekerja di baliknya.",
    evidence: [
      {
        file: "entities/booking.py",
        text: "booking.state mengembalikan objek state sesuai status. confirm() dan check_in() mendelegasikan keputusan ke state tersebut.",
      },
      {
        file: "payment_methods/registry.py",
        text: "method_for(code) mengembalikan BankTransfer, EWallet, atau Cash. PaymentService cukup memakai requires_proof dan instructions().",
      },
      {
        file: "core/exceptions.py",
        text: "DomainError dan turunannya membawa code serta http_status. Satu exception handler di main.py memetakan semuanya ke respons JSON.",
      },
    ],
    snippet: {
      title: "app/domain/booking_states/registry.py",
      code: `STATE_REGISTRY: dict[BookingStatus, BookingState] = {
    BookingStatus.PENDING_PAYMENT: PendingPaymentState(),
    BookingStatus.CONFIRMED: ConfirmedState(),
    BookingStatus.CHECKED_IN: CheckedInState(),
    BookingStatus.CHECKED_OUT: CheckedOutState(),
    BookingStatus.CANCELLED: CancelledState(),
}

def state_for(status: BookingStatus) -> BookingState:
    return STATE_REGISTRY[status]`,
    },
    why: "Tidak ada rantai if status == ... di service. Menambah state atau metode pembayaran berarti menambah kelas dan entri registry, bukan menambah cabang di use case.",
  },
];

export function PillarSection() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      {PILLARS.map((pillar) => (
        <article key={pillar.number} className="neo-panel overflow-hidden">
          <header className={`${pillar.tone} border-b-[3px] border-[#161614] p-6`}>
            <div className="flex items-start justify-between gap-4">
              <span className="font-mono text-4xl font-black leading-none">{pillar.number}</span>
              <span className="neo-chip">Pilar OOP</span>
            </div>
            <h3 className="mt-5 text-3xl font-black uppercase leading-none tracking-[-0.03em] sm:text-4xl">
              {pillar.title}
            </h3>
            <p className="mt-2 font-mono text-sm font-bold uppercase tracking-[0.16em]">
              {pillar.english}
            </p>
          </header>

          <div className="p-6">
            <p className="text-base leading-8">{pillar.definition}</p>

            <div className="mt-6 space-y-3 border-t-2 border-[#161614] pt-5">
              <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
                Bukti di repositori
              </p>
              {pillar.evidence.map((item) => (
                <div key={item.file} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-2 w-2 shrink-0 bg-[#161614]"
                  />
                  <p className="text-sm leading-6">
                    <FileRef>{item.file}</FileRef>{" "}
                    <span className="text-[#3c3a34]">{item.text}</span>
                  </p>
                </div>
              ))}
            </div>

            <CodeBlock title={pillar.snippet.title} code={pillar.snippet.code} className="mt-6" />

            <div className="mt-6 border-t-2 border-[#161614] pt-4">
              <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
                Kenapa ini penting
              </p>
              <p className="mt-2 text-sm leading-7 text-[#3c3a34]">{pillar.why}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
