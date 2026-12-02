import Link from "next/link";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { Button } from "@/components/ui/button";
import { getSiteConfig } from "@/lib/site";

export default function NotFoundPage() {
  const site = getSiteConfig();

  return (
    <section className="mx-auto flex min-h-[65vh] w-full max-w-[760px] flex-col items-start justify-center px-6 py-20 lg:px-10">
      <AnimatedRoosterLogo variant="icon" size="md" decorative siteName={site.name} />
      <p className="mt-6 text-sm uppercase tracking-[0.2em] text-gold-deep">404</p>
      <h1 className="signature-rule mt-3 font-serif text-4xl text-charcoal sm:text-5xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-6 max-w-xl text-base leading-7 text-ink-secondary">
        Tautan yang Anda buka tidak tersedia atau telah berpindah. Silakan kembali ke beranda atau lihat daftar kamar yang tersedia.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Button asChild size="lg">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/rooms">Lihat kamar</Link>
        </Button>
      </div>
    </section>
  );
}
