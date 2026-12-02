import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { RoomCatalog } from "@/components/room-catalog";
import { SearchForm } from "@/components/search-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { cachedRoomTypes } from "@/lib/api/server";
import { photos } from "@/lib/photos";
import { getSiteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menginap dengan tenang",
  description: "Cari kamar, pesan reservasi, dan kelola seluruh proses menginap di Nocturn Haven.",
};

export default async function HomePage() {
  const [roomTypes, site] = await Promise.all([cachedRoomTypes(), Promise.resolve(getSiteConfig())]);

  return (
    <>
      <section className="relative isolate flex min-h-[72vh] items-end overflow-hidden bg-charcoal">
        <Image
          src={photos.hero}
          alt="Arsitektur dan area terbuka Nocturn Haven"
          fill
          priority
          loading="eager"
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-charcoal/55" aria-hidden />
        <AnimatedRoosterLogo
          variant="icon"
          size="xl"
          tone="light"
          decorative
          className="pointer-events-none absolute bottom-10 right-10 hidden opacity-20 lg:block"
        />
        <div className="relative mx-auto w-full max-w-[1440px] px-6 pb-16 pt-32 lg:px-10 lg:pb-24">
          <p className="text-sm uppercase tracking-[0.4em] text-beige">
            {site.name} · Hotel butik
          </p>
          <h1 className="mt-6 max-w-4xl font-serif text-5xl leading-[1.05] text-white sm:text-6xl lg:text-7xl">
            Di mana setiap menginap <em className="text-gold">menjadi kenangan</em>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-beige/90">
            Ruang yang tenang, detail yang dipikirkan matang, dan reservasi yang jelas dari awal hingga akhir menginap.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-beige/60 text-white hover:border-white hover:bg-white hover:text-charcoal"
            >
              <a href="#akomodasi">Jelajahi kamar</a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-beige/60 text-white hover:border-white hover:bg-white hover:text-charcoal"
            >
              <Link href="/booking">Rencanakan menginap</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="reservasi" className="bg-ivory px-6 py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid w-full max-w-[1180px] gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Pesan langsung"
              title="Tanggal Anda, kamar kami."
              description="Tentukan rentang menginap dan jumlah tamu. Kami hanya menampilkan kamar yang tersedia untuk tanggal tersebut."
            />
          </div>
          <div className="lg:col-span-7">
            <SearchForm />
          </div>
        </div>
      </section>

      <section id="akomodasi" className="border-t border-line bg-beige/40 px-6 py-20 lg:px-10">
        <div className="mx-auto w-full max-w-[1440px]">
          <SectionHeading
            eyebrow="Akomodasi"
            title="Akomodasi yang dipilih dengan saksama"
            description="Setiap tipe kamar menawarkan keseimbangan antara ketenangan, kenyamanan, dan ruang untuk benar-benar beristirahat."
          />
          <RoomCatalog roomTypes={roomTypes} />
        </div>
      </section>
    </>
  );
}
