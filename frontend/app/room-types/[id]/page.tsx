import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RoomGlyph } from "@/components/room-type-card";
import { cachedRoomTypes } from "@/lib/api/server";
import { formatIDR, toISODate } from "@/lib/format";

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
      <Link href="/" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
        Kembali ke beranda
      </Link>

      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        <section className="rounded-xl border-t-4 border-navy-deep bg-surface p-6 lg:col-span-7">
          <RoomGlyph name={roomType.name} />
          <p className="mt-6 text-sm text-slate-500">Tipe kamar</p>
          <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">
            {roomType.name}
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-600">
            {roomType.description ?? "Kamar dengan fasilitas standar hotel."}
          </p>
          <dl className="mt-8 grid gap-4 border-t border-slate-line pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Kapasitas</dt>
              <dd className="mt-1 text-sm tabular-nums text-navy">{roomType.capacity} tamu</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Harga per malam</dt>
              <dd className="mt-1 font-display text-xl tabular-nums text-navy">
                {formatIDR(roomType.price_per_night)}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="rounded-xl border border-slate-line bg-surface p-6 lg:col-span-5">
          <h2 className="font-display text-xl text-navy">Lanjutkan reservasi</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Harga di atas adalah tarif per malam. Ketersediaan dan total akhir ditampilkan setelah tanggal menginap dipilih.
          </p>
          <Link
            href={searchHref}
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f]"
          >
            Cari kamar tersedia
          </Link>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Maksimal {roomType.capacity} tamu per kamar sesuai kapasitas tipe ini.
          </p>
        </aside>
      </div>
    </div>
  );
}
