import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Users } from "lucide-react";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cachedRoomTypes } from "@/lib/api/server";
import { formatIDR, toISODate } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import { roomPhoto, photos } from "@/lib/photos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail tipe kamar",
  description: "Lihat kapasitas, harga, dan fasilitas tipe kamar Nocturn Haven.",
};

export default async function RoomTypeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const roomTypes = await cachedRoomTypes();
  const roomType = roomTypes.find((item) => String(item.id) === id);
  if (!roomType) notFound();

  const today = new Date();
  const checkIn = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  const checkOut = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3));
  const searchHref = `/rooms?check_in=${checkIn}&check_out=${checkOut}&guests=${roomType.capacity}`;

  return (
    <div className="mx-auto w-full max-w-[1180px] px-6 py-12 lg:px-10 lg:py-16">
      <Link
        href="/"
        className="inline-flex min-h-12 items-center gap-2 text-sm text-ink-muted transition-colors hover:text-charcoal"
      >
        <ArrowLeft size={18} strokeWidth={1.5} aria-hidden /> Kembali ke beranda
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden bg-beige">
            <Image
              src={roomPhoto(roomType.name, roomType.id)}
              alt={`Suasana kamar ${roomTypeName(roomType.name)}`}
              fill
              priority
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover"
            />
          </div>
          <div className="mt-8">
            <p className="text-sm uppercase tracking-[0.16em] text-gold-deep">Tipe kamar</p>
            <h1 className="signature-rule mt-3 font-serif text-4xl font-normal text-charcoal sm:text-5xl">
              {roomTypeName(roomType.name)}
            </h1>
            <p className="editorial-lead mt-6">
              {roomType.description ?? "Kamar dengan fasilitas standar hotel."}
            </p>
            <dl className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-2 text-sm uppercase tracking-[0.1em] text-ink-muted">
                  <Users size={16} strokeWidth={1.5} aria-hidden /> Kapasitas
                </dt>
                <dd className="mt-2 text-sm tabular-nums text-charcoal">{roomType.capacity} tamu</dd>
              </div>
              <div>
                <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Harga per malam</dt>
                <dd className="mt-2 font-serif text-xl tabular-nums text-charcoal">
                  {formatIDR(roomType.price_per_night)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="relative mb-6 aspect-[16/9] overflow-hidden bg-beige">
            <Image
              src={photos.detail}
              alt="Detail interior Nocturn Haven"
              fill
              sizes="(max-width: 1024px) 100vw, 34vw"
              className="object-cover"
            />
          </div>
          <div className="border border-line bg-white p-6 lg:sticky lg:top-24">
            <p className="eyebrow">Lanjutkan reservasi</p>
            <h2 className="mt-3 font-serif text-2xl font-normal text-charcoal">
              Pilih tanggal dan kamar Anda
            </h2>
            <p className="mt-4 text-sm leading-7 text-ink-muted">
              Tarif di atas adalah harga per malam. Ketersediaan dan total akhir ditampilkan setelah tanggal menginap dipilih.
            </p>
            <Button asChild className="mt-6 w-full">
              <Link href={searchHref}>
                Cari kamar tersedia <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
              </Link>
            </Button>
            <p className="mt-4 text-sm leading-5 text-ink-muted">
              Maksimal {roomType.capacity} tamu per kamar sesuai kapasitas tipe ini.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
