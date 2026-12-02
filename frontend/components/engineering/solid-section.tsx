import { CodeBlock, FileRef } from "@/components/engineering/neo-primitives";

type Principle = {
  letter: string;
  name: string;
  meaning: string;
  tone: string;
  summary: string;
  evidence: { file: string; text: string }[];
  snippet?: { title: string; code: string };
  note: string;
};

const PRINCIPLES: Principle[] = [
  {
    letter: "S",
    name: "Single Responsibility",
    meaning: "Satu kelas, satu alasan untuk berubah.",
    tone: "neo-bg-gold",
    summary:
      "Setiap lapisan memiliki pekerjaan sempit: router mengurus HTTP, service mengurus use case, repository mengurus persistensi, serializer mengurus bentuk respons.",
    evidence: [
      {
        file: "routers/bookings.py",
        text: "create_booking() hanya membaca request, memanggil service.create(), lalu mengubah entitas menjadi BookingOut.",
      },
      {
        file: "schemas/serializers.py",
        text: "booking_out(), payment_out(), dan user_out() memetakan entitas ke respons. Tidak ada aturan transisi di sini.",
      },
      {
        file: "repositories/base.py",
        text: "SqlAlchemyRepository hanya menyediakan add(), get(), dan save(); tidak ada aturan bisnis di repository generik.",
      },
      {
        file: "main.py",
        text: "Satu exception handler memetakan DomainError; router tidak perlu menulis try/except untuk setiap aturan.",
      },
    ],
    snippet: {
      title: "app/api/v1/routers/bookings.py",
      code: `@router.post("", response_model=BookingOut, status_code=201)
def create_booking(
    request: BookingCreateRequest,
    service: BookingServiceDep,
    container: ContainerDep,
    user: GuestUser,
) -> BookingOut:
    booking = service.create(
        guest_id=user.id,
        room_id=request.room_id,
        check_in=request.check_in_date,
        check_out=request.check_out_date,
        guest_count=request.guest_count,
    )
    return booking_out(booking, container.clock.today(), container.settings)`,
    },
    note: "Kalau aturan berubah, yang disentuh adalah rule atau entity. Kalau kontrak HTTP berubah, yang disentuh adalah router dan schema. Keduanya tidak saling menarik.",
  },
  {
    letter: "O",
    name: "Open/Closed",
    meaning: "Terbuka untuk ekstensi, tertutup untuk modifikasi logika inti.",
    tone: "neo-bg-mint",
    summary:
      "Aturan baru masuk sebagai objek yang mengimplementasikan kontrak. Validator dan service tidak perlu menambah cabang if baru.",
    evidence: [
      {
        file: "rules/booking_rules.py",
        text: "BookingValidator menerima daftar BookingRule. Setiap rule punya check() sendiri; validator hanya melakukan perulangan.",
      },
      {
        file: "payment_methods/registry.py",
        text: "Metode pembayaran baru cukup menambah subclass PaymentMethod dan satu entri registry. PaymentService tidak berubah.",
      },
      {
        file: "booking_states/registry.py",
        text: "State baru cukup menambah subclass BookingState dan entri STATE_REGISTRY; entity tetap memanggil state_for().",
      },
    ],
    snippet: {
      title: "app/domain/rules/booking_rules.py",
      code: `class BookingValidator:
    def __init__(self, rules: Sequence[BookingRule]) -> None:
        self._rules = tuple(rules)

    def validate(self, ctx: BookingContext) -> None:
        for rule in self._rules:
            rule.check(ctx)`,
    },
    note: "Menambah aturan tetap menyentuh daftar komposisi di service. Itu titik konfigurasi, bukan logika validator —Validator tetap tertutup untuk perubahan.",
  },
  {
    letter: "L",
    name: "Liskov Substitution",
    meaning: "Subtipe harus bisa menggantikan supertipe tanpa merusak kontrak.",
    tone: "neo-bg-salmon",
    summary:
      "Implementasi in-memory di tes dan implementasi SQLAlchemy di produksi memenuhi port yang sama. State booking juga dapat saling menggantikan lewat state_for().",
    evidence: [
      {
        file: "tests/unit/test_lsp_contracts.py",
        text: "InMemoryUsers dan InMemoryRooms diuji terhadap IUserRepository dan IRoomRepository yang sama dengan adapter SQLAlchemy.",
      },
      {
        file: "booking_states/base.py",
        text: "Semua state mengembalikan CheckResult = tuple[bool, str]. Tidak ada subclass yang mengubah bentuk hasil.",
      },
      {
        file: "ports/services.py",
        text: "SqlAlchemyUnitOfWork, HotelClock, dan LocalFileStorage dapat disubstitusi oleh implementasi lain selama kontrak port dipenuhi.",
      },
    ],
    snippet: {
      title: "backend/tests/unit/test_lsp_contracts.py",
      code: `@pytest.fixture(params=[InMemoryUsers, InMemoryRooms], ids=["users", "rooms"])
def memory_repo(request):
    return request.param()

def test_semua_port_repository_adalah_abc() -> None:
    for port in (
        IUserRepository, IRoomTypeRepository, IRoomRepository,
        IBookingReader, IBookingWriter, IPaymentRepository, IReviewRepository,
    ):
        assert issubclass(port, ABC)
        assert port.__abstractmethods__`,
    },
    note: "Kontrak tidak hanya diasumsikan; ia diuji. Inilah yang membuat penggantian adapter aman saat tes atau saat infrastruktur berubah.",
  },
  {
    letter: "I",
    name: "Interface Segregation",
    meaning: "Klien tidak dipaksa bergantung pada method yang tidak dipakai.",
    tone: "neo-bg-periwinkle",
    summary:
      "Port dipecah kecil dan spesifik. Pembaca booking tidak menerima method tulis; service hanya melihat operasi yang relevan dengan use case-nya.",
    evidence: [
      {
        file: "ports/repositories.py",
        text: "IBookingReader dan IBookingWriter dipisah. UnitOfWork mengekspos bookings sebagai reader dan booking_writer sebagai writer.",
      },
      {
        file: "ports/repositories.py",
        text: "Repository user, room type, room, payment, dan review berdiri sendiri; tidak ada satu 'god repository'.",
      },
      {
        file: "payment_methods/base.py",
        text: "PaymentConfig adalah Protocol yang hanya berisi bank_name, bank_account_number, ewallet_name, dan ewallet_number.",
      },
    ],
    snippet: {
      title: "app/domain/ports/repositories.py",
      code: `class IBookingReader(ABC):
    @abstractmethod
    def get(self, booking_id: int) -> Booking | None: ...

    @abstractmethod
    def list_for_guest(
        self, guest_id: int, status: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]: ...


class IBookingWriter(ABC):
    @abstractmethod
    def add(self, booking: Booking) -> Booking: ...`,
    },
    note: "Fake di tes cukup mengimplementasikan method yang benar-benar dipanggil. Tidak ada method kosong yang hanya memenuhi formalitas antarmuka.",
  },
  {
    letter: "D",
    name: "Dependency Inversion",
    meaning: "Bergantung pada abstraksi, bukan detail konkret.",
    tone: "neo-bg-gold",
    summary:
      "Domain menetapkan port; infrastructure menyediakan adapter; Container menjadi satu-satunya composition root yang merakit semuanya.",
    evidence: [
      {
        file: "core/container.py",
        text: "Container membuat HotelClock, Argon2PasswordHasher, JwtTokenService, dan LocalFileStorage sebagai implementasi port.",
      },
      {
        file: "application/services/bookings.py",
        text: "BookingService menerima Callable[[], UnitOfWork] dan Clock; ia tidak membuat Session atau memanggil datetime.now().",
      },
      {
        file: "api/v1/deps.py",
        text: "Dependency FastAPI hanya mengambil service dari Container. PaymentVerifierDep menggunakan abstraksi PaymentVerifier, bukan kelas konkret.",
      },
    ],
    snippet: {
      title: "app/core/container.py",
      code: `class Container:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.clock: Clock = HotelClock(settings.hotel_timezone)
        self.hasher: PasswordHasher = Argon2PasswordHasher()
        self.tokens: TokenService = JwtTokenService(settings)
        self.storage: FileStorage = LocalFileStorage(settings.proof_dir)

    def bookings(self, session_factory=None) -> BookingService:
        factory = lambda: self.uow(session_factory)
        return BookingService(factory, self.clock)`,
    },
    note: "Karena service hanya tahu port, tes dapat mengganti jam, storage, dan session factory tanpa menyentuh logika bisnis. Arah dependensi menuju domain, bukan menjauh darinya.",
  },
];

export function SolidSection() {
  return (
    <div className="space-y-6">
      {PRINCIPLES.map((principle) => (
        <article key={principle.letter} className="neo-panel overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <header
              className={`${principle.tone} border-b-[3px] border-[#161614] p-6 lg:col-span-4 lg:border-b-0 lg:border-r-[3px]`}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-7xl font-black leading-[0.8] tracking-[-0.06em]">
                  {principle.letter}
                </span>
                <span className="neo-chip">SOLID</span>
              </div>
              <h3 className="mt-5 text-2xl font-black uppercase leading-none tracking-[-0.025em]">
                {principle.name}
              </h3>
              <p className="mt-3 text-sm font-semibold leading-6">{principle.meaning}</p>
            </header>

            <div className="p-6 lg:col-span-8">
              <p className="text-base leading-8">{principle.summary}</p>

              <div className="mt-5 space-y-3 border-t-2 border-[#161614] pt-5">
                <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
                  Bukti di repositori
                </p>
                {principle.evidence.map((item) => (
                  <div key={`${principle.letter}-${item.file}-${item.text.slice(0, 12)}`} className="flex gap-3">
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

              {principle.snippet && (
                <CodeBlock
                  title={principle.snippet.title}
                  code={principle.snippet.code}
                  className="mt-6"
                />
              )}

              <p className="mt-5 border-t-2 border-[#161614] pt-4 text-sm leading-7 text-[#3c3a34]">
                <span className="font-mono text-sm font-black uppercase tracking-[0.12em] text-[#161614]">
                  Catatan:{" "}
                </span>
                {principle.note}
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
