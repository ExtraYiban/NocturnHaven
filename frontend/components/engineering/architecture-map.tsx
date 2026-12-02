import { NeoChip } from "@/components/engineering/neo-primitives";

const LAYERS = [
  {
    number: "01",
    title: "API",
    folder: "app/api/v1/",
    tone: "neo-bg-gold",
    body: "Router FastAPI menerima HTTP, membaca cookie sesi, memilih use case, dan mengembalikan respons. Tidak ada SQL maupun aturan bisnis di lapisan ini.",
    detail: "33 endpoint · 7 router · deps.py",
  },
  {
    number: "02",
    title: "Application",
    folder: "app/application/services/",
    tone: "neo-bg-periwinkle",
    body: "Service mengorkestrasi satu use case: membuka transaksi, memanggil repository lewat port, menjalankan aturan domain, lalu mengembalikan entitas.",
    detail: "BookingService · PaymentService · AuthService · ReportService",
  },
  {
    number: "03",
    title: "Domain",
    folder: "app/domain/",
    tone: "neo-bg-mint",
    body: "Tempat entitas, value object, state, rule, dan port. Domain tidak mengimpor FastAPI atau modul infrastructure; ia menjadi pusat bahasa bisnis.",
    detail: "Entity · Value Object · Rule · State · Port",
  },
  {
    number: "04",
    title: "Infrastructure",
    folder: "app/infrastructure/",
    tone: "neo-bg-salmon",
    body: "Adapter konkret: repository SQLAlchemy, Unit of Work, penyimpanan bukti, jam hotel, dan keamanan. Semuanya mengimplementasikan port dari domain.",
    detail: "SqlAlchemyUnitOfWork · LocalFileStorage · HotelClock",
  },
] as const;

const RULES = [
  "Router tidak mengimpor Session atau menulis query SQL.",
  "Service tidak memanggil datetime.now(), Path, atau Session secara langsung.",
  "Domain tidak mengimpor FastAPI maupun app.infrastructure.",
  "Infrastructure boleh mengimpor domain, bukan sebaliknya.",
] as const;

export function ArchitectureMap() {
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 lg:col-span-7">
        <ol className="space-y-0">
          {LAYERS.map((layer, index) => (
            <li key={layer.title}>
              <div className={`neo-panel-flat ${layer.tone} p-5 sm:p-6`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-sm font-black">{layer.number}</span>
                    <h3 className="text-2xl font-black uppercase tracking-[-0.02em]">
                      {layer.title}
                    </h3>
                  </div>
                  <span className="neo-chip">{layer.folder}</span>
                </div>
                <p className="mt-4 max-w-xl text-base leading-7">{layer.body}</p>
                <p className="mt-4 font-mono text-sm font-bold uppercase tracking-[0.08em] opacity-80">
                  {layer.detail}
                </p>
              </div>
              {index < LAYERS.length - 1 && (
                <div className="flex h-8 items-center justify-center" aria-hidden="true">
                  <span className="font-mono text-lg font-black">↓</span>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <aside className="min-w-0 space-y-6 lg:col-span-5">
        <div className="neo-panel p-6">
          <NeoChip tone="gold">Arah dependensi</NeoChip>
          <pre className="mt-5 overflow-x-auto border-[3px] border-[#161614] bg-[#161614] p-4 font-mono text-sm leading-7 text-[#f3efe4]">
{`API ──▶ Application ──▶ Domain
                         ▲
Infrastructure ──────────┘`}
          </pre>
          <ul className="mt-5 space-y-3">
            {RULES.map((rule) => (
              <li key={rule} className="flex gap-3 text-sm leading-6">
                <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 bg-[#161614]" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="neo-panel neo-bg-gold p-6">
          <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
            Catatan jujur
          </p>
          <p className="mt-3 text-sm leading-7">
            Entitas domain dipetakan langsung dengan SQLAlchemy ORM. Ini kompromi
            pragmatis untuk ukuran MVP. Batas yang tetap dijaga: service dan router
            tidak mengetahui SQL, dan aturan bisnis tidak berpindah ke controller.
          </p>
        </div>
      </aside>
    </div>
  );
}
