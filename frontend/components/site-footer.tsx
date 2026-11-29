import Link from "next/link";

import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-charcoal text-beige">
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-6 py-16 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-5">
          <p className="font-serif text-2xl tracking-[0.16em] text-white">{site.name}</p>
          <span className="mt-3 block h-px w-12 bg-gold" aria-hidden />
          <p className="mt-5 max-w-sm text-sm leading-7 text-beige/70">
            Hotel butik untuk perjalanan yang tenang: kamar terkurasi, reservasi jelas, dan layanan yang mengerti kapan harus hadir dan kapan memberi ruang.
          </p>
        </div>
        <div className="lg:col-span-4">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Kontak</p>
          <p className="mt-5 text-sm leading-7 text-beige/80">{site.address}</p>
          <p className="mt-2 text-sm tabular-nums text-beige/80">{site.phone}</p>
        </div>
        <nav aria-label="Navigasi kaki halaman" className="flex flex-col gap-3 lg:col-span-3">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Jelajahi</p>
          <Link href="/rooms" className="inline-flex min-h-11 items-center text-sm text-beige/80 hover:text-white">
            Kamar
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center text-sm text-beige/80 hover:text-white">
            Masuk
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1440px] px-6 py-5 text-xs tracking-[0.04em] text-beige/50 lg:px-10">
          © {new Date().getFullYear()} {site.name}. Seluruh hak dilindungi.
        </p>
      </div>
    </footer>
  );
}
