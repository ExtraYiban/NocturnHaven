import type { Metadata } from "next";

import { RoomTypeCard } from "@/components/room-type-card";
import { SearchForm } from "@/components/search-form";
import { cachedRoomTypes } from "@/lib/api/server";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nocturn Haven — Menginap dengan tenang",
  description: "Cari kamar, pesan reservasi, dan kelola seluruh proses menginap di Nocturn Haven.",
};

export default async function HomePage() {
  const roomTypes = await cachedRoomTypes();

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-6 py-16 lg:grid-cols-12 lg:items-center lg:px-10 lg:py-24">
          <div className="lg:col-span-5">
            <p className="text-sm text-gold">Reservasi langsung</p>
            <h1 className="signature-rule mt-4 font-display text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
              Reservasi kamar {site.name}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
              Pilih tanggal menginap dan jumlah tamu. Sistem menunjukkan kamar yang benar-benar tersedia untuk rentang tersebut.
            </p>
            <dl className="mt-10 flex flex-wrap gap-10 border-t border-white/10 pt-8 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Alamat</dt>
                <dd className="mt-1 text-white">{site.address}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Telepon</dt>
                <dd className="mt-1 tabular-nums text-white">{site.phone}</dd>
              </div>
            </dl>
          </div>
          <div className="lg:col-span-7 lg:justify-self-end lg:w-full lg:max-w-xl">
            <SearchForm />
          </div>
        </div>
      </section>

      <section className="bg-slate-canvas px-6 py-16 lg:px-10">
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Pilihan kamar</p>
              <h2 className="mt-2 font-display text-3xl text-navy sm:text-4xl">Tipe kamar</h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Harga per malam ditampilkan sebelum tanggal menginap dipilih.
            </p>
          </div>

          {roomTypes.length === 0 ? (
            <p className="mt-10 rounded-xl border border-dashed border-slate-line bg-surface p-8 text-sm text-slate-500">
              Tipe kamar belum tersedia.
            </p>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {roomTypes.map((roomType) => (
                <RoomTypeCard key={roomType.id} roomType={roomType} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
