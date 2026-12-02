import type { Metadata } from "next";
import Link from "next/link";

import { ArchitectureMap } from "@/components/engineering/architecture-map";
import { CodeBlock, FileRef, NeoChip, NeoSectionHeading } from "@/components/engineering/neo-primitives";
import { PillarSection } from "@/components/engineering/pillar-section";
import { RequestFlow } from "@/components/engineering/request-flow";
import { SolidSection } from "@/components/engineering/solid-section";

export const metadata: Metadata = {
  title: "OOP & SOLID di backend",
  description:
    "Bedah implementasi empat pilar OOP dan lima prinsip SOLID pada backend Nocturn Haven, lengkap dengan rujukan file, alur reservasi, dan trade-off arsitektur.",
};

const NAV_ITEMS = [
  { href: "#peta", label: "Peta" },
  { href: "#pilar", label: "4 Pilar OOP" },
  { href: "#solid", label: "5 Prinsip SOLID" },
  { href: "#alur", label: "Alur Request" },
  { href: "#trade-off", label: "Trade-off" },
  { href: "#verifikasi", label: "Verifikasi" },
] as const;

const STATS = [
  { value: "33", label: "Endpoint HTTP", note: "7 router FastAPI" },
  { value: "66", label: "Tes backend", note: "unit + integrasi" },
  { value: "5", label: "State booking", note: "state pattern" },
  { value: "3", label: "Metode bayar", note: "registry polimorfik" },
] as const;

const SPECS = [
  ["Runtime", "Python 3.14"],
  ["Framework", "FastAPI"],
  ["ORM", "SQLAlchemy 2"],
  ["Database", "PostgreSQL"],
  ["Pola", "Ports & Adapters"],
  ["Konteks", "MVP Gate 1"],
] as const;

const TRADE_OFFS = [
  {
    title: "Yang dijaga",
    tone: "neo-bg-mint",
    items: [
      "Arah dependensi selalu menuju domain.",
      "Aturan bisnis tinggal di rule, state, atau entity — bukan router.",
      "Port kecil dan spesifik, sehingga adapter mudah diganti.",
      "Satu UnitOfWork untuk setiap operasi ubah-data.",
    ],
  },
  {
    title: "Kompromi sadar",
    tone: "neo-bg-gold",
    items: [
      "Entity domain sekaligus model ORM SQLAlchemy; belum dipisah dari mapper.",
      "Beberapa impor lokal dipakai untuk memutus siklus relasi Booking ↔ Payment ↔ Review.",
      "Container DI ditulis manual, bukan memakai framework.",
      "Daftar rule dikomposisikan manual di constructor service.",
    ],
  },
  {
    title: "Yang sengaja tidak dilakukan",
    tone: "neo-bg-salmon",
    items: [
      "Tidak ada rantai if status == ... di service.",
      "Tidak ada query SQL atau Session di router.",
      "Tidak ada generic repository raksasa untuk semua entitas.",
      "Tidak ada service locator atau Session global.",
      "Tidak ada datetime.now() langsung di service.",
    ],
  },
] as const;

const KEY_FILES = [
  { file: "app/domain/booking_states/base.py", note: "Kontrak state + aturan pembatalan H-1." },
  { file: "app/domain/rules/booking_rules.py", note: "Empat rule BR-01..BR-04 dan validator." },
  { file: "app/domain/ports/repositories.py", note: "Port persistensi yang dipecah kecil." },
  { file: "app/domain/ports/services.py", note: "Port Clock, FileStorage, UnitOfWork, PaymentVerifier." },
  { file: "app/core/container.py", note: "Composition root untuk seluruh adapter." },
  { file: "app/infrastructure/db/uow.py", note: "Batas transaksi dan rollback." },
  { file: "tests/unit/test_lsp_contracts.py", note: "Tes kontrak substitusi implementasi." },
] as const;

export default function EngineeringPage() {
  return (
    <article className="neo-page">
      <div className="neo-strip" aria-hidden="true">
        <div className="flex min-w-max items-center gap-8 px-6">
          <span>Nocturn Haven · Engineering Dossier</span>
          <span>OOP</span>
          <span>SOLID</span>
          <span>FastAPI</span>
          <span>PostgreSQL</span>
          <span>Ports &amp; Adapters</span>
          <span>State Pattern</span>
          <span>Unit of Work</span>
        </div>
      </div>

      <header className="relative overflow-hidden border-b-[3px] border-[#161614] bg-[#161614] text-[#f3efe4]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 hidden select-none text-[26rem] font-black leading-none text-transparent opacity-20 lg:block"
          style={{ WebkitTextStroke: "2px #d9c08a" }}
        >
          OOP
        </span>

        <div className="relative mx-auto grid w-full max-w-[1440px] gap-10 px-6 py-14 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-20">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex flex-wrap gap-3">
              <NeoChip tone="gold">Backend dossier</NeoChip>
              <NeoChip>Gate 1 · MVP</NeoChip>
              <NeoChip>Bahasa Indonesia</NeoChip>
            </div>

            <h1 className="mt-7 max-w-4xl text-5xl font-black uppercase leading-[0.92] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              OOP &amp; SOLID,
              <br />
              <span className="text-[#d9c08a]">dibuktikan</span> di kode.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-[#f3efe4]/85 sm:text-lg">
              Bukan ringkasan teori. Halaman ini membedah implementasi nyata di
              backend Nocturn Haven: state booking yang terkapsul, port untuk
              persistensi, registry polimorfik, dan satu alur reservasi yang menjaga
              transaksi dari HTTP sampai commit.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a href="#pilar" className="neo-btn neo-btn--gold">
                Baca empat pilar
              </a>
              <a href="#peta" className="neo-btn neo-btn--paper">
                Lihat peta arsitektur
              </a>
            </div>

            <p className="mt-6 font-mono text-sm font-bold uppercase tracking-[0.1em] text-[#f3efe4]/60">
              Path kode relatif terhadap folder backend/; path dokumentasi dari root repositori.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="neo-panel neo-rotate-a bg-[#fffdf7] p-5 text-[#161614] sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#161614] pb-4">
                <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
                  Spec sheet
                </p>
                <span className="font-mono text-sm font-black uppercase tracking-[0.14em] text-[#5b4a2a]">
                  NH / ENG / 01
                </span>
              </div>
              <dl className="mt-2">
                {SPECS.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-baseline justify-between gap-4 border-b border-[#161614]/25 py-3"
                  >
                    <dt className="font-mono text-sm font-bold uppercase tracking-[0.1em] text-[#5b4a2a]">
                      {label}
                    </dt>
                    <dd className="text-right font-mono text-sm font-black">{value}</dd>
                  </div>
                ))}
              </dl>
              <div
                aria-hidden="true"
                className="mt-5 h-9 border-[3px] border-[#161614]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(90deg, #161614 0 6px, transparent 6px 10px, #161614 10px 12px, transparent 12px 22px)",
                }}
              />
              <p className="mt-3 font-mono text-sm font-bold uppercase tracking-[0.16em] text-[#5b4a2a]">
                Repositori · dokumentasi internal
              </p>
            </div>
          </div>
        </div>
      </header>

      <dl className="mx-auto grid w-full max-w-[1440px] grid-cols-2 border-b-[3px] border-[#161614] lg:grid-cols-4">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col border-b-2 border-r-2 border-[#161614] p-5 last:border-r-0 odd:border-r-2 lg:border-b-0 lg:p-6 [&:nth-child(2)]:border-r-0 lg:[&:nth-child(2)]:border-r-2"
          >
            <dt className="order-2 mt-2 text-sm font-black uppercase tracking-[-0.01em]">
              {stat.label}
            </dt>
            <dd className="order-1 font-mono text-4xl font-black leading-none sm:text-5xl">
              {stat.value}
            </dd>
            <p className="order-3 mt-1 font-mono text-sm font-bold uppercase tracking-[0.08em] text-[#5b4a2a]">
              {stat.note}
            </p>
          </div>
        ))}
      </dl>

      <nav
        aria-label="Navigasi halaman rekayasa"
        className="sticky top-[76px] z-30 border-b-[3px] border-[#161614] bg-[#fffdf7] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="mx-auto flex w-full max-w-[1440px] overflow-x-auto px-6 lg:px-10">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} className="neo-nav-link">
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-10">
        <section id="peta" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="01"
            kicker="Peta arsitektur"
            title="Empat lapisan, satu arah dependensi."
            description="Backend dipisahkan menjadi API, application, domain, dan infrastructure. Domain menjadi pusat; adapter menyesuaikan diri pada port yang didefinisikan domain."
          />
          <div className="mt-10">
            <ArchitectureMap />
          </div>
        </section>

        <div className="neo-rule" aria-hidden="true" />

        <section id="pilar" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="02"
            kicker="Empat pilar OOP"
            title="Bukan istilah di slide. Ini kode yang berjalan."
            description="Setiap pilar ditunjukkan lewat kelas, method, dan file nyata. Cuplikan sengaja dipotong pendek agar yang terlihat adalah keputusan desainnya, bukan seluruh implementasi."
          />
          <div className="mt-10">
            <PillarSection />
          </div>
        </section>

        <div className="neo-rule" aria-hidden="true" />

        <section id="solid" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="03"
            kicker="Lima prinsip SOLID"
            title="Lima prinsip, dibaca dari file yang benar-benar dipanggil."
            description="SOLID bukan checklist kosmetik. Bagian ini menunjukkan di mana setiap prinsip muncul, apa yang dihindari, dan batas kompromi yang diambil pada skala MVP."
          />
          <div className="mt-10">
            <SolidSection />
          </div>
        </section>

        <div className="neo-rule" aria-hidden="true" />

        <section id="alur" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="04"
            kicker="Alur request"
            title="Dari POST sampai commit, tanpa lompatan ajaib."
            description="Contoh konkret: membuat reservasi. Urutan ini memperlihatkan bagaimana router, service, UnitOfWork, rule, entity, dan serializer bekerja dalam satu transaksi."
          />
          <div className="mt-10">
            <RequestFlow />
          </div>
        </section>

        <div className="neo-rule" aria-hidden="true" />

        <section id="trade-off" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="05"
            kicker="Trade-off"
            title="Yang dijaga, yang dikompromikan, yang sengaja tidak dilakukan."
            description="Arsitektur yang baik bukan yang paling banyak polanya, melainkan yang batasannya jelas. Berikut keputusan yang diambil dan harga yang dibayar."
          />
          <div className="mt-10 grid items-start gap-6 lg:grid-cols-3">
            {TRADE_OFFS.map((panel) => (
              <section key={panel.title} className="neo-panel overflow-hidden">
                <div className={`${panel.tone} border-b-[3px] border-[#161614] p-5`}>
                  <h3 className="text-xl font-black uppercase tracking-[-0.02em]">
                    {panel.title}
                  </h3>
                </div>
                <ul className="space-y-3 p-5">
                  {panel.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-2 w-2 shrink-0 bg-[#161614]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <div className="neo-rule" aria-hidden="true" />

        <section id="verifikasi" className="neo-section py-14 lg:py-20">
          <NeoSectionHeading
            index="06"
            kicker="Verifikasi"
            title="Cara membuktikan halaman ini tidak menambah klaim palsu."
            description="Angka dan perilaku di halaman ini berasal dari repositori. Jalankan perintah berikut untuk memeriksa ulang tes, tipe, build, dan skenario end-to-end."
          />

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-7">
              <CodeBlock
                title="Verifikasi lokal"
                code={`cd backend
PYTHONPATH=. .venv/bin/python -m pytest -q
# 66 passed

cd ../frontend
npm run lint
npx tsc --noEmit
npm run build
npm run test:e2e
# 6 passed (acceptance)`}
              />
              <div className="neo-panel neo-bg-gold mt-6 p-5">
                <p className="text-sm leading-7">
                  Angka <strong>33 endpoint</strong>, <strong>66 tes</strong>,{" "}
                  <strong>5 state</strong>, dan <strong>3 metode pembayaran</strong>{" "}
                  dihitung dari kode pada repositori ini. Hasil pengujian lengkap
                  dicatat di <FileRef>docs/VERIFICATION.md</FileRef>.
                </p>
              </div>
            </div>

            <aside className="neo-panel min-w-0 p-6 lg:col-span-5">
              <p className="font-mono text-sm font-black uppercase tracking-[0.14em]">
                File yang layak dibaca lebih dulu
              </p>
              <ul className="mt-4 space-y-4">
                {KEY_FILES.map((item) => (
                  <li key={item.file} className="border-b-2 border-[#161614]/20 pb-4 last:border-b-0 last:pb-0">
                    <FileRef>{item.file}</FileRef>
                    <p className="mt-2 text-sm leading-6 text-[#3c3a34]">{item.note}</p>
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          <div className="neo-panel neo-bg-ink mt-10 flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-mono text-sm font-bold uppercase tracking-[0.14em] text-[#d9c08a]">
                Selesai membaca
              </p>
              <p className="mt-2 max-w-2xl text-lg font-black uppercase leading-tight tracking-[-0.02em]">
                Kode yang baik tetap harus bisa dipakai. Kembali ke alur reservasi.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/rooms" className="neo-btn neo-btn--gold">
                Lihat kamar
              </Link>
              <Link href="/" className="neo-btn neo-btn--paper">
                Beranda
              </Link>
            </div>
          </div>

          <p className="mt-6 font-mono text-sm font-bold uppercase tracking-[0.08em] text-[#5b4a2a]">
            Halaman statis · tidak memanggil API · tidak menampilkan data tamu
          </p>
        </section>
      </div>
    </article>
  );
}
