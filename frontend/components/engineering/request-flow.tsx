import { CodeBlock, NeoChip } from "@/components/engineering/neo-primitives";

const STEPS = [
  {
    number: "01",
    title: "HTTP masuk",
    code: "POST /api/v1/bookings",
    body: "Router create_booking() menerima payload. Dependensi GuestUser sudah memvalidasi cookie sesi dan memastikan peran pengguna adalah Guest.",
  },
  {
    number: "02",
    title: "Service dirakit",
    code: "Container.bookings()",
    body: "Container membuat BookingService dengan factory UnitOfWork dan Clock. Router tidak pernah menyentuh Session atau password hasher.",
  },
  {
    number: "03",
    title: "Transaksi dibuka",
    code: "with self._uow_factory() as uow:",
    body: "SqlAlchemyUnitOfWork membuat satu Session dan seluruh repository untuk transaksi ini. Satu use case, satu unit kerja.",
  },
  {
    number: "04",
    title: "Kamar dikunci",
    code: "uow.rooms.lock_by_id(room_id)",
    body: "Query memakai SELECT ... FOR UPDATE. Baris kamar terkunci sebelum pengecekan overlap, sehingga dua permintaan bersamaan tidak bisa lolos sebagai double booking.",
  },
  {
    number: "05",
    title: "Aturan dijalankan",
    code: "BookingValidator.validate(ctx)",
    body: "Empat rule berjalan berurutan: check-out setelah check-in, kapasitas tamu, kamar tidak dalam perawatan, dan tidak ada interval yang bertabrakan.",
  },
  {
    number: "06",
    title: "Entitas menyimpan",
    code: "Booking.create(...) + Payment.create(...)",
    body: "Booking lahir dengan status PENDING_PAYMENT. Payment UNPAID dibuat dalam UnitOfWork yang sama, sehingga tidak ada booking tanpa entri pembayaran.",
  },
  {
    number: "07",
    title: "Commit atau rollback",
    code: "SqlAlchemyUnitOfWork.__exit__",
    body: "Jika tidak ada exception, Session.commit() dijalankan. Jika ada DomainError, Session.rollback() memastikan tidak ada data setengah jadi.",
  },
  {
    number: "08",
    title: "Serialisasi respons",
    code: "booking_out(booking, today, settings)",
    body: "Serializer menghitung label status dan flag aksi (cancel, check_in, check_out, review, payment). FastAPI mengembalikan 201 tanpa membocorkan field internal.",
  },
];

export function RequestFlow() {
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <ol className="min-w-0 space-y-4 lg:col-span-7">
        {STEPS.map((step, index) => (
          <li key={step.number} className="relative pl-14 sm:pl-16">
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center border-[3px] border-[#161614] bg-[#d9c08a] font-mono text-sm font-black sm:h-12 sm:w-12"
            >
              {step.number}
            </span>
            {index < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute bottom-[-18px] left-[19px] top-10 w-[3px] bg-[#161614] sm:left-[23px] sm:top-12"
              />
            )}
            <div className="neo-panel-flat p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-black uppercase tracking-[-0.02em]">
                  {step.title}
                </h3>
                <code className="min-w-0 break-words font-mono text-sm font-bold text-[#5b4a2a]">
                  {step.code}
                </code>
              </div>
              <p className="mt-3 text-sm leading-7 text-[#3c3a34]">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <aside className="min-w-0 space-y-6 lg:col-span-5">
        <div className="neo-panel neo-bg-ink p-6">
          <NeoChip tone="gold">Kontrak transaksi</NeoChip>
          <p className="mt-4 text-sm leading-7 text-[#f3efe4]/90">
            UnitOfWork adalah batas transaksi sekaligus pintu ke repository. Service
            tidak pernah melakukan commit sendiri; semua diputuskan di satu tempat.
          </p>
          <CodeBlock
            className="mt-5"
            title="app/infrastructure/db/uow.py"
            code={`def __exit__(self, exc_type, exc, tb) -> None:
    try:
        if exc_type is None:
            self._session.commit()
        else:
            self._session.rollback()
    finally:
        self._session.close()`}
          />
        </div>

        <div className="neo-panel neo-bg-salmon p-6">
          <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
            Bila aturan gagal
          </p>
          <p className="mt-3 text-sm leading-7">
            Rule melempar{" "}
            <code className="break-words border border-[#161614] bg-[#fffdf7] px-1 font-mono text-sm">
              BusinessRuleViolation
            </code>
            . Exception handler di{" "}
            <code className="break-words border border-[#161614] bg-[#fffdf7] px-1 font-mono text-sm">
              main.py
            </code>{" "}
            mengubahnya menjadi HTTP 409 dengan pesan Bahasa Indonesia. UoW sudah
            melakukan rollback sebelum respons dikirim.
          </p>
        </div>

        <div className="neo-panel neo-bg-mint p-6">
          <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
            Kenapa dikunci lebih dulu?
          </p>
          <p className="mt-3 text-sm leading-7">
            Pengecekan overlap saja tidak cukup jika dua permintaan datang bersamaan.
            Lock pada baris kamar membuat permintaan kedua menunggu, lalu melihat data
            terbaru setelah permintaan pertama commit.
          </p>
        </div>
      </aside>
    </div>
  );
}
