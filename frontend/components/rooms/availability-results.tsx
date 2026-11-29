"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatIDR } from "@/lib/format";
import type { Role, Room } from "@/lib/api/types";
import clsx from "clsx";

interface AvailabilityResultsProps {
  checkIn: string;
  checkOut: string;
  guests: number;
  role: Role | null;
}

export function AvailabilityResults({ checkIn, checkOut, guests, role }: AvailabilityResultsProps) {
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const query = useQuery({
    queryKey: ["availability", checkIn, checkOut, guests],
    queryFn: () => api.availability(checkIn, checkOut, guests),
  });

  const groups = useMemo(() => {
    const result = new Map<string, { name: string; description: string | null; capacity: number; price: string; rooms: Room[] }>();
    for (const room of query.data ?? []) {
      const key = String(room.room_type_id);
      const group = result.get(key) ?? {
        name: room.room_type_name,
        description: room.room_type?.description ?? null,
        capacity: room.capacity,
        price: room.price_per_night,
        rooms: [],
      };
      group.rooms.push(room);
      result.set(key, group);
    }
    return [...result.values()];
  }, [query.data]);

  const next = selectedRoom
    ? `/booking/new?room_id=${selectedRoom.id}&check_in_date=${checkIn}&check_out_date=${checkOut}&guests=${guests}`
    : "";
  const ctaHref = role === "GUEST" ? next : `/login?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Hasil pencarian</p>
          <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Kamar tersedia</h1>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-500">Check-in</p>
            <p className="mt-1 tabular-nums text-navy">{formatDate(checkIn)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Check-out</p>
            <p className="mt-1 tabular-nums text-navy">{formatDate(checkOut)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tamu</p>
            <p className="mt-1 tabular-nums text-navy">{guests} orang</p>
          </div>
          <Link href="/" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
            Ubah pencarian
          </Link>
        </div>
      </div>

      {query.isPending && (
        <div className="mt-10">
          <LoadingState label="Mencari kamar" />
        </div>
      )}

      {query.isError && (
        <div className="mt-10">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}

      {query.isSuccess && groups.length === 0 && (
        <div className="mt-10 rounded-xl border border-dashed border-slate-line bg-surface p-10 text-center">
          <p className="font-display text-xl text-navy">Tidak ada kamar untuk tanggal ini</p>
          <p className="mt-2 text-sm text-slate-600">Coba ubah tanggal atau kurangi jumlah tamu.</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f]"
          >
            Ubah tanggal
          </Link>
        </div>
      )}

      <div className="mt-10 space-y-6">
        {groups.map((group) => (
          <section key={group.name} className="rounded-xl border-t-4 border-navy-deep bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl text-navy">{group.name}</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  {group.description ?? "Kamar dengan fasilitas standar hotel."}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Kapasitas</p>
                <p className="mt-1 text-sm tabular-nums text-navy">{group.capacity} tamu</p>
                <p className="mt-2 font-display text-xl tabular-nums text-navy">{formatIDR(group.price)}</p>
                <p className="text-xs text-slate-500">per malam</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label={`Nomor kamar ${group.name}`}>
              {group.rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelectedRoom(room)}
                  aria-pressed={selectedRoom?.id === room.id}
                  className={clsx(
                    "min-h-11 rounded-lg border px-4 text-sm tabular-nums transition-colors",
                    selectedRoom?.id === room.id
                      ? "border-navy bg-navy text-white"
                      : "border-slate-line bg-surface text-navy hover:border-navy",
                  )}
                >
                  Kamar {room.room_number}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {selectedRoom && role !== "ADMIN" && (
        <div className="sticky bottom-4 mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-line bg-surface p-5 shadow-[0_12px_32px_rgba(17,24,39,0.12)]">
          <div>
            <p className="text-xs text-slate-500">Kamar dipilih</p>
            <p className="mt-1 font-display text-xl text-navy">Kamar {selectedRoom.room_number}</p>
            <p className="mt-1 text-sm tabular-nums text-slate-600">
              {formatIDR(selectedRoom.price_per_night)} per malam
            </p>
          </div>
          <Link
            href={ctaHref}
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-gold px-6 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f]"
          >
            Pesan Kamar {selectedRoom.room_number}
          </Link>
        </div>
      )}
    </div>
  );
}
