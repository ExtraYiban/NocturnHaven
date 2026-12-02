"use client";

import Link from "next/link";
import { useEffect } from "react";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { useSite } from "@/components/providers";
import { Button } from "@/components/ui/button";

export default function RouteError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const site = useSite();

  useEffect(() => {
    console.error("Kesalahan tampilan halaman:", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[65vh] w-full max-w-[760px] flex-col items-start justify-center px-6 py-20 lg:px-10">
      <AnimatedRoosterLogo variant="icon" size="md" decorative siteName={site.name} />
      <p className="mt-6 text-sm uppercase tracking-[0.2em] text-danger">Gangguan sementara</p>
      <h1 className="signature-rule mt-3 font-serif text-4xl text-charcoal sm:text-5xl">
        Halaman gagal dimuat
      </h1>
      <p className="mt-6 max-w-xl text-base leading-7 text-ink-secondary">
        Terjadi kendala saat memuat halaman ini. Silakan coba muat ulang beberapa saat lagi.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Button type="button" size="lg" onClick={() => retry()}>
          Coba lagi
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
      </div>
    </section>
  );
}
